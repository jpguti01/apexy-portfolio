/**
 * Apex Rewards — funções core (Sprint 1).
 *
 * Spec: docs/superpowers/specs/2026-05-08-apex-rewards-doctor-program-design.md
 *
 * Hooks de earning (Sprint 2) e UI de redemption (Sprint 3) plugam nessas
 * funções. Toda chamada usa admin client pra contornar RLS — earning/redemption
 * são privilegiadas e auditadas.
 */
import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createAdminClient } from '@/lib/supabase/server';
import type { Database } from '@/types/database';
import {
  calcLevelFromLifetimePoints,
  EARN_CONFIG,
  LEVEL_CONFIG,
  nextLevelInfo,
  REDEEM_CONFIG,
  TIER_MULTIPLIER,
  type EarnAction,
  type RedeemReward,
  type RewardLevel,
} from './config';
import { getCurrentDoctorTier, type Tier } from '@/lib/tiers';
import { applyRedemptionSideEffect, expireRedemptionsAndReverse } from './redeem-effects';

export * from './config';
export { getActivePerks, type ActivePerks } from './redeem-effects';
// Re-export pra simplicidade (consumers chamam de @/lib/rewards)
export { getWeeklyMissions, type MissionKind, type MissionRow } from './missions';

const FEATURE_FLAG_KEY = 'doctor_rewards_enabled';

/**
 * Checa se o programa Apex Rewards está habilitado globalmente.
 * Cacheado por request via React `cache()`? Não — server-side function pura,
 * cada caller decide se cacheia.
 */
export async function isRewardsEnabled(): Promise<boolean> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('feature_flags')
    .select('enabled_globally')
    .eq('key', FEATURE_FLAG_KEY)
    .maybeSingle();
  return data?.enabled_globally === true;
}

// ============================================================================
// Read APIs
// ============================================================================

export interface RewardsBalance {
  totalPoints: number;
  lifetimePoints: number;
  level: RewardLevel;
  levelPerk: string;
  multiplier: number;
  next: { next: RewardLevel | null; pointsToNext: number };
  referralCode: string | null;
  /** Equivalente em BRL do saldo atual. */
  estimatedBRL: number;
}

export async function getRewardsBalance(doctorId: string, tier: Tier): Promise<RewardsBalance | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('doctor_rewards')
    .select('total_points, lifetime_points, current_level, referral_code')
    .eq('doctor_id', doctorId)
    .maybeSingle();

  if (!data) return null;

  const level = data.current_level as RewardLevel;
  const next = nextLevelInfo(level, data.lifetime_points);
  const tierMult = TIER_MULTIPLIER[tier];
  const levelMult = LEVEL_CONFIG[level].bonusMultiplier;

  // Estimativa de "valor" do saldo: usa menor recompensa de desconto direto
  // disponível como referência (R$ 50 por 2.500 pts = R$ 0,02/pt). Não é
  // conversão linear — apenas teto pra UI mostrar potencial de uso.
  const ptsPerBRL = 2500 / 50; // 50 pts/BRL
  const estimatedBRL = Math.floor((data.total_points / ptsPerBRL) * 100) / 100;

  return {
    totalPoints: data.total_points,
    lifetimePoints: data.lifetime_points,
    level,
    levelPerk: LEVEL_CONFIG[level].perk,
    multiplier: tierMult * levelMult,
    next,
    referralCode: data.referral_code,
    estimatedBRL,
  };
}

// ============================================================================
// Earn (Sprint 2 plugs into this)
// ============================================================================

export interface AwardPointsInput {
  doctorId: string;
  action: EarnAction;
  /** Override base points (só pra `admin_grant`; outras ações usam EARN_CONFIG). */
  basePointsOverride?: number;
  referenceId?: string;
  metadata?: Record<string, unknown>;
}

export interface AwardPointsResult {
  ok: boolean;
  reason?: 'capped' | 'one_time_already_earned' | 'no_doctor_rewards_row' | 'invalid_action' | 'feature_disabled';
  awardedPoints?: number;
  newBalance?: number;
  newLevel?: RewardLevel;
  leveledUp?: boolean;
}

/**
 * Concede pontos pra um doctor.
 *
 * - Aplica multiplicador do tier (e bônus do nível, se houver)
 * - Respeita cap mensal e flag oneTime
 * - Insere row em `doctor_rewards_earnings`
 * - Atualiza saldo + lifetime + nível em `doctor_rewards`
 *
 * Idempotência: se você passar `referenceId` igual a uma earning anterior
 * com mesma ação, retorna `capped` (evita double-counting).
 */
export async function awardPoints(input: AwardPointsInput): Promise<AwardPointsResult> {
  const cfg = EARN_CONFIG[input.action];
  if (!cfg) return { ok: false, reason: 'invalid_action' };

  // Programa global desligado → não-op (não bloqueia caller; útil pra hooks
  // que só pontuam se flag tiver ligada, sem precisar checar separadamente).
  if (!(await isRewardsEnabled())) return { ok: false, reason: 'feature_disabled' };

  const admin = createAdminClient();

  // 1. Idempotency check (se referenceId dado)
  if (input.referenceId) {
    const { data: existing } = await admin
      .from('doctor_rewards_earnings')
      .select('id')
      .eq('doctor_id', input.doctorId)
      .eq('action', input.action)
      .eq('reference_id', input.referenceId)
      .maybeSingle();
    if (existing) return { ok: false, reason: 'capped' };
  }

  // 2. One-time check
  if (cfg.oneTime) {
    const { count } = await admin
      .from('doctor_rewards_earnings')
      .select('id', { count: 'exact', head: true })
      .eq('doctor_id', input.doctorId)
      .eq('action', input.action);
    if ((count ?? 0) > 0) return { ok: false, reason: 'one_time_already_earned' };
  }

  // 3. Monthly cap check
  if (cfg.monthlyCap !== null) {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    const { count } = await admin
      .from('doctor_rewards_earnings')
      .select('id', { count: 'exact', head: true })
      .eq('doctor_id', input.doctorId)
      .eq('action', input.action)
      .gte('created_at', startOfMonth.toISOString());
    if ((count ?? 0) >= cfg.monthlyCap) return { ok: false, reason: 'capped' };
  }

  // 4. Resolve doctor tier + nível atual pra multiplicador efetivo
  const { data: doctor } = await admin
    .from('doctors')
    .select('subscription_tier, subscription_expires_at')
    .eq('id', input.doctorId)
    .maybeSingle();
  if (!doctor) return { ok: false, reason: 'no_doctor_rewards_row' };

  const tier: Tier = (doctor.subscription_tier as Tier | null) ?? 'free';
  // Nota: NÃO aplicamos `effectiveTier` aqui pra simplicidade — pontuação reflete
  // tier "comprado" no momento da ação. Se assinatura tá expirada o effectiveTier
  // retornaria free; aqui assumimos que o doctor pagou e ganha o multiplicador.

  const tierMult = TIER_MULTIPLIER[tier];

  const { data: rewards } = await admin
    .from('doctor_rewards')
    .select('current_level')
    .eq('doctor_id', input.doctorId)
    .maybeSingle();

  if (!rewards) return { ok: false, reason: 'no_doctor_rewards_row' };

  const level = rewards.current_level as RewardLevel;
  const levelMult = LEVEL_CONFIG[level].bonusMultiplier;

  // Campaign multiplier — boost sazonal aplicado em cima de tier × level.
  // Best-effort: falhar = 1.0 (sem boost). Retorna campaign_id pra rastreio.
  const { getCampaignMultiplierWithId } = await import('./campaigns');
  const { multiplier: campaignMult, campaignId: appliedCampaignId } =
    await getCampaignMultiplierWithId(input.action);

  const effectiveMultiplier = tierMult * levelMult * campaignMult;

  // 5. Calcular pontos efetivos
  const basePoints = input.action === 'admin_grant'
    ? Math.max(0, input.basePointsOverride ?? 0)
    : cfg.basePoints;
  const effectivePoints = Math.round(basePoints * effectiveMultiplier);

  if (effectivePoints === 0) return { ok: false, reason: 'invalid_action' };

  // 6. Insert earning — metadata inclui campaign_id se aplicável (analytics)
  const earningMetadata: Record<string, unknown> = {
    ...(input.metadata ?? {}),
  };
  if (appliedCampaignId) {
    earningMetadata.campaign_id = appliedCampaignId;
    earningMetadata.campaign_multiplier = campaignMult;
  }

  await admin.from('doctor_rewards_earnings').insert({
    doctor_id: input.doctorId,
    action: input.action,
    base_points: basePoints,
    multiplier: effectiveMultiplier,
    effective_points: effectivePoints,
    reference_id: input.referenceId ?? null,
    metadata: earningMetadata as never,
  });

  // 7. Atualizar saldo + lifetime
  // Lê o estado atual e faz update atomico via RPC se houver, senão UPDATE direto.
  const { data: current } = await admin
    .from('doctor_rewards')
    .select('total_points, lifetime_points, current_level')
    .eq('doctor_id', input.doctorId)
    .single();

  const newTotal = (current?.total_points ?? 0) + effectivePoints;
  const newLifetime = (current?.lifetime_points ?? 0) + effectivePoints;
  const newLevel = calcLevelFromLifetimePoints(newLifetime);
  const leveledUp = newLevel !== current?.current_level;

  await admin
    .from('doctor_rewards')
    .update({
      total_points: newTotal,
      lifetime_points: newLifetime,
      current_level: newLevel,
    })
    .eq('doctor_id', input.doctorId);

  return {
    ok: true,
    awardedPoints: effectivePoints,
    newBalance: newTotal,
    newLevel,
    leveledUp,
  };
}

// ============================================================================
// Redeem (Sprint 3 plugs into this)
// ============================================================================

export interface RedeemInput {
  doctorId: string;
  reward: RedeemReward;
}

export interface RedeemResult {
  ok: boolean;
  reason?: 'insufficient_points' | 'invalid_reward' | 'no_doctor_rewards_row' | 'side_effect_failed';
  redemptionId?: string;
  expiresAt?: string;
  newBalance?: number;
  /** Detalhes do side-effect (ex: couponCode, newExpiresAt) pra UI mostrar. */
  effectDetails?: Record<string, unknown>;
}

export async function redeemReward(input: RedeemInput): Promise<RedeemResult> {
  const cfg = REDEEM_CONFIG[input.reward];
  if (!cfg) return { ok: false, reason: 'invalid_reward' };

  const admin = createAdminClient();

  // Campaign discount — % off em cost_points. Best-effort. Retorna campaign_id pra rastreio.
  const { getCampaignDiscountWithId } = await import('./campaigns');
  const { discountPct, campaignId: redemptionCampaignId } =
    await getCampaignDiscountWithId(input.reward);
  const effectiveCost = discountPct > 0
    ? Math.ceil(cfg.costPoints * (1 - discountPct / 100))
    : cfg.costPoints;

  const { data: current } = await admin
    .from('doctor_rewards')
    .select('total_points')
    .eq('doctor_id', input.doctorId)
    .maybeSingle();

  if (!current) return { ok: false, reason: 'no_doctor_rewards_row' };
  if (current.total_points < effectiveCost) return { ok: false, reason: 'insufficient_points' };

  const expiresAt = cfg.durationDays
    ? new Date(Date.now() + cfg.durationDays * 86400_000).toISOString()
    : null;

  const redemptionMetadata: Record<string, unknown> = {};
  if (discountPct > 0) {
    redemptionMetadata.discount_pct = discountPct;
    redemptionMetadata.original_cost = cfg.costPoints;
    if (redemptionCampaignId) redemptionMetadata.campaign_id = redemptionCampaignId;
  }

  const { data: redemption } = await admin
    .from('doctor_rewards_redemptions')
    .insert({
      doctor_id: input.doctorId,
      reward: input.reward,
      cost_points: effectiveCost,
      status: 'active',
      expires_at: expiresAt,
      metadata: Object.keys(redemptionMetadata).length > 0
        ? (redemptionMetadata as never)
        : undefined,
    })
    .select('id')
    .single();

  // Decrementa saldo (lifetime mantém)
  const newBalance = current.total_points - effectiveCost;
  await admin
    .from('doctor_rewards')
    .update({ total_points: newBalance })
    .eq('doctor_id', input.doctorId);

  // Aplica side-effect (cupom, extensão de subscription, etc).
  // Se falhar: marca redemption como 'refunded' e devolve pontos.
  const effect = await applyRedemptionSideEffect(input.reward, input.doctorId);
  if (!effect.ok) {
    console.error('[rewards] side-effect failed, refunding', { reward: input.reward, reason: effect.reason });
    await admin
      .from('doctor_rewards_redemptions')
      .update({ status: 'refunded', metadata: { error: effect.reason } as never })
      .eq('id', redemption?.id ?? '');
    await admin
      .from('doctor_rewards')
      .update({ total_points: current.total_points })
      .eq('doctor_id', input.doctorId);
    return { ok: false, reason: 'side_effect_failed', effectDetails: { error: effect.reason } };
  }

  // Atualiza redemption com detalhes do side-effect (couponCode, etc)
  if (effect.details) {
    await admin
      .from('doctor_rewards_redemptions')
      .update({ metadata: effect.details as never })
      .eq('id', redemption?.id ?? '');
  }

  return {
    ok: true,
    redemptionId: redemption?.id,
    expiresAt: expiresAt ?? undefined,
    newBalance,
    effectDetails: effect.details,
  };
}

// ============================================================================
// Bootstrap — cria doctor_rewards row + referral_code na primeira vez
// ============================================================================

/**
 * Garante que o doctor tem uma row em doctor_rewards (cria se não tiver).
 * Gera referral_code único baseado no slug ou nome.
 */
export async function ensureDoctorRewardsRow(doctorId: string): Promise<{ created: boolean; referralCode: string }> {
  const admin = createAdminClient();
  const { data: existing } = await admin
    .from('doctor_rewards')
    .select('referral_code')
    .eq('doctor_id', doctorId)
    .maybeSingle();
  if (existing) return { created: false, referralCode: existing.referral_code };

  // Gera código baseado no slug do doctor + suffix random pra unicidade
  const { data: doctor } = await admin
    .from('doctors')
    .select('public_slug, profile_id')
    .eq('id', doctorId)
    .single();

  let baseSlug = (doctor?.public_slug ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
  if (!baseSlug || baseSlug.length < 3) {
    // Fallback: pega 4 chars do profile_id
    baseSlug = (doctor?.profile_id ?? '').replace(/-/g, '').slice(0, 4).toUpperCase();
  }

  // 4-char random suffix
  const suffix = Math.floor(Math.random() * 9000 + 1000).toString();
  const referralCode = `APEX-${baseSlug}${suffix}`;

  await admin.from('doctor_rewards').insert({
    doctor_id: doctorId,
    referral_code: referralCode,
    total_points: 0,
    lifetime_points: 0,
    current_level: 'bronze',
  });

  // Welcome bonus + onboarding missions (primeira vez = first signup)
  // Best-effort — falhas não impedem signup.
  try {
    await awardPointsSafe({
      doctorId,
      action: 'onboarding_complete',
      basePointsOverride: 100,
      referenceId: doctorId, // 1× lifetime via reference_id
      metadata: { kind: 'welcome_bonus' },
    });
    const { ensureOnboardingMissions } = await import('./onboarding-missions');
    await ensureOnboardingMissions(doctorId);
  } catch (err) {
    console.warn('[rewards/onboarding-bootstrap]', err);
  }

  return { created: true, referralCode };
}

// ============================================================================
// Helper pra hooks chamarem (resolve doctor_id a partir de profile)
// ============================================================================

export async function getDoctorIdFromProfile(
  supabase: SupabaseClient<Database>,
  profileId: string,
): Promise<string | null> {
  const { data } = await supabase
    .from('doctors')
    .select('id')
    .eq('profile_id', profileId)
    .maybeSingle();
  return data?.id ?? null;
}

// Re-export tier helper pra simplicidade
export { getCurrentDoctorTier };

// ============================================================================
// awardPointsSafe — wrapper fire-and-forget pra hooks plugarem sem medo
// ============================================================================

/**
 * Versão "safe" do awardPoints — captura qualquer erro internamente e loga.
 * Hooks de event devem usar esta — pontuação NUNCA pode quebrar a operação
 * primária (criar consulta, postar conteúdo, etc).
 */
export async function awardPointsSafe(input: AwardPointsInput): Promise<void> {
  try {
    const result = await awardPoints(input);
    if (!result.ok && result.reason !== 'capped' && result.reason !== 'feature_disabled' && result.reason !== 'one_time_already_earned') {
      console.warn('[rewards] awardPoints non-ok', { action: input.action, doctorId: input.doctorId, reason: result.reason });
    }
  } catch (err) {
    console.error('[rewards] awardPointsSafe failed', { action: input.action, doctorId: input.doctorId, err });
  }
}

// ============================================================================
// Recompensas passivas — checadas quando doctor abre saldo (sem cron)
// ============================================================================

/**
 * Checa e concede recompensas passivas (streak 30d e monthly_loyalty).
 *
 * Streak 30d: doctor com 30 dias consecutivos de "atividade" — definida como
 * existir pelo menos uma row em `apex_audit` (uso do Apex Clínico) ou um
 * `appointments` com `created_at` em cada dia. Implementação simples: conta
 * dias distintos com appointments criados nos últimos 30 dias. Se ≥30, eligível.
 *
 * Monthly loyalty: 1× por mês calendário, se doctor é Pro/Master assinante
 * ativo (effectiveTier !== 'free').
 *
 * Idempotência: ambas usam `monthlyCap=1` no EARN_CONFIG, então só pontuam 1×
 * por mês mesmo se chamado múltiplas vezes.
 */
export async function processPassiveRewards(doctorId: string): Promise<{
  streakAwarded: boolean;
  loyaltyAwarded: boolean;
  redemptionsExpired: number;
  masterReverted: boolean;
  missionsCompleted: string[];
  loginStreak: number;
  loginStreakBonus: { days: number; points: number } | null;
  achievementsUnlocked: string[];
  freezeConsumed: boolean;
}> {
  if (!(await isRewardsEnabled())) {
    return {
      streakAwarded: false,
      loyaltyAwarded: false,
      redemptionsExpired: 0,
      masterReverted: false,
      missionsCompleted: [],
      loginStreak: 0,
      loginStreakBonus: null,
      achievementsUnlocked: [],
      freezeConsumed: false,
    };
  }

  // Expira redemptions vencidas + reverte master temp se necessário (lazy cron)
  const { expired, masterReverted } = await expireRedemptionsAndReverse(doctorId);

  // Garante missões da semana + recalcula progresso (pode completar e pontuar)
  const { ensureWeeklyMissions, progressWeeklyMissions } = await import('./missions');
  await ensureWeeklyMissions(doctorId);
  const missionsResult = await progressWeeklyMissions(doctorId);

  // Login streak: marca login do dia + bônus se atingiu threshold
  const { processLoginStreak } = await import('./login-streak');
  const streakResult = await processLoginStreak(doctorId);

  // Achievements: checa marcos vitalícios desbloqueados (best-effort)
  const { processAchievements } = await import('./achievements');
  const achievementsResult = await processAchievements(doctorId);

  const admin = createAdminClient();
  const result = {
    streakAwarded: false,
    loyaltyAwarded: false,
    redemptionsExpired: expired,
    masterReverted,
    missionsCompleted: missionsResult.completed as string[],
    loginStreak: streakResult.currentStreak,
    loginStreakBonus: streakResult.bonusAwarded,
    achievementsUnlocked: achievementsResult.unlocked as string[],
    freezeConsumed: streakResult.freezeConsumed,
  };

  // 1. Monthly loyalty — só Pro/Master no plano efetivo, e só 1× por mês
  const { data: doctor } = await admin
    .from('doctors')
    .select('subscription_tier, subscription_expires_at')
    .eq('id', doctorId)
    .maybeSingle();

  if (doctor) {
    const tier = (doctor.subscription_tier as 'free' | 'pro' | 'master' | null) ?? 'free';
    const expiresAt = (doctor as { subscription_expires_at: string | null }).subscription_expires_at;
    const isActive = tier !== 'free' && (!expiresAt || new Date(expiresAt) > new Date());
    if (isActive) {
      const r = await awardPoints({ doctorId, action: 'monthly_loyalty' });
      if (r.ok) result.loyaltyAwarded = true;
    }
  }

  // 2. Streak 30 dias — checa se doctor teve ≥30 dias com appointments criados
  // nos últimos 30 dias. Simplificação: conta dias distintos.
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400_000).toISOString();
  const { data: appts } = await admin
    .from('appointments')
    .select('created_at')
    .eq('doctor_id', doctorId)
    .gte('created_at', thirtyDaysAgo);

  if (appts && appts.length > 0) {
    const distinctDays = new Set(
      appts.map((a) => new Date(a.created_at as string).toISOString().slice(0, 10))
    );
    if (distinctDays.size >= 30) {
      const r = await awardPoints({ doctorId, action: 'streak_30d' });
      if (r.ok) result.streakAwarded = true;
    }
  }

  return result;
}
