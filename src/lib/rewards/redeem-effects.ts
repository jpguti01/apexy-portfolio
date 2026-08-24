/**
 * Side-effects de resgate.
 *
 * Após `redeemReward()` decrementar pontos e criar row em
 * `doctor_rewards_redemptions`, esta função aplica o efeito real:
 *   - free_month: estende subscription_expires_at por 30d
 *   - upgrade_master_30d: tier=master + expires_at +30d
 *   - invoice_discount_50: gera cupom único de R$ 50 (max 1 use)
 *   - apex_credits_50, marketplace_boost_7d, badge_top_nutri: passivos —
 *     consumidos por queries em redemption table (sem mutação extra)
 */
import 'server-only';
import { randomBytes } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { createAdminClient } from '@/lib/supabase/server';
import type { RedeemReward } from './config';

export interface SideEffectResult {
  ok: boolean;
  reason?: string;
  /** Detalhes pra propagar no payload de resposta da API. */
  details?: Record<string, unknown>;
}

export async function applyRedemptionSideEffect(
  reward: RedeemReward,
  doctorId: string,
): Promise<SideEffectResult> {
  const admin = createAdminClient();

  switch (reward) {
    case 'free_month':
      return extendSubscription(admin, doctorId, 30, /* upgradeTier */ undefined);

    case 'upgrade_master_30d':
      return extendSubscription(admin, doctorId, 30, 'master');

    case 'invoice_discount_50':
      return createInvoiceDiscountCoupon(admin, doctorId);

    case 'apex_credits_50':
    case 'marketplace_boost_7d':
    case 'badge_top_nutri':
    case 'streak_freeze_1d':
      // Perks passivos — consumidos por queries.
      // - apex_credits_50: rate-limit checa hasActiveCreditsBoost(doctorId)
      // - marketplace_boost_7d: ranking checa hasActiveMarketplaceBoost(doctorId)
      // - badge_top_nutri: perfil público checa hasBadge(doctorId, 'top_nutri')
      // - streak_freeze_1d: processLoginStreak consome se doctor pulou 1 dia
      // Helpers em getActivePerks() abaixo.
      return { ok: true, details: { kind: 'passive' } };

    default:
      return { ok: false, reason: 'unknown_reward' };
  }
}

// ----------------------------------------------------------------------------
// Estende subscription (free_month, upgrade_master_30d)
// ----------------------------------------------------------------------------

async function extendSubscription(
  admin: SupabaseClient<Database>,
  doctorId: string,
  days: number,
  upgradeTier?: 'master',
): Promise<SideEffectResult> {
  const { data: doctor } = await admin
    .from('doctors')
    .select('subscription_tier, subscription_expires_at')
    .eq('id', doctorId)
    .maybeSingle();
  if (!doctor) return { ok: false, reason: 'doctor_not_found' };

  const now = new Date();
  const currentExpires = doctor.subscription_expires_at ? new Date(doctor.subscription_expires_at) : null;
  const baseDate = currentExpires && currentExpires > now ? currentExpires : now;
  const newExpires = new Date(baseDate.getTime() + days * 86400_000);

  const update: { subscription_expires_at: string; subscription_tier?: string } = {
    subscription_expires_at: newExpires.toISOString(),
  };

  // Upgrade temporário: salva tier original em metadata da redemption pra reverter
  // depois (reversão é manual ou via cron — fora de escopo Sprint 5).
  if (upgradeTier && doctor.subscription_tier !== upgradeTier) {
    update.subscription_tier = upgradeTier;
  }

  const { error } = await admin.from('doctors').update(update).eq('id', doctorId);
  if (error) return { ok: false, reason: `subscription_update_failed: ${error.message}` };

  // Log no histórico de subscription pra auditoria
  await admin.from('doctor_subscription_events').insert({
    doctor_id: doctorId,
    from_tier: (doctor.subscription_tier as string | null) ?? null,
    to_tier: (update.subscription_tier ?? doctor.subscription_tier) as string,
    reason: 'admin_manual',
    notes: upgradeTier
      ? `rewards: upgrade temporário pra ${upgradeTier} + ${days}d`
      : `rewards: ${days}d grátis adicionados`,
  });

  return {
    ok: true,
    details: {
      newExpiresAt: newExpires.toISOString(),
      tier: update.subscription_tier ?? doctor.subscription_tier,
    },
  };
}

// ----------------------------------------------------------------------------
// Cupom de R$ 50 desconto (invoice_discount_50)
// ----------------------------------------------------------------------------

async function createInvoiceDiscountCoupon(
  admin: SupabaseClient<Database>,
  doctorId: string,
): Promise<SideEffectResult> {
  // Resolve profile_id do doctor pra anchor de per_user_limit
  const { data: doctor } = await admin
    .from('doctors')
    .select('profile_id')
    .eq('id', doctorId)
    .maybeSingle();
  if (!doctor) return { ok: false, reason: 'doctor_not_found' };

  // Gera código único: APEXR-<8 chars>
  const suffix = randomBytes(4).toString('hex').toUpperCase();
  const code = `APEXR-${suffix}`;

  const expiresAt = new Date(Date.now() + 90 * 86400_000).toISOString();

  const { data: coupon, error } = await admin
    .from('coupons')
    .insert({
      code,
      discount_type: 'fixed_amount',
      discount_value: 5000, // R$ 50,00 em centavos
      applies_to_tiers: ['pro', 'master'],
      applies_to_audience: ['doctor'],
      max_uses: 1,
      per_user_limit: 1,
      starts_at: new Date().toISOString(),
      expires_at: expiresAt,
      active: true,
    })
    .select('id, code')
    .single();

  if (error || !coupon) return { ok: false, reason: `coupon_create_failed: ${error?.message ?? 'unknown'}` };

  return {
    ok: true,
    details: {
      couponCode: coupon.code,
      couponId: coupon.id,
      expiresAt,
      discountBRL: 50,
      kind: 'coupon',
    },
  };
}

// ============================================================================
// Helpers — checar perks ativos (consumidos por outros sistemas)
// ============================================================================

export interface ActivePerks {
  hasApexCreditsBoost: boolean;
  hasMarketplaceBoost: boolean;
  hasTopNutriBadge: boolean;
  hasMasterTempUpgrade: boolean;
  /** Próxima expiração relevante, pra UI. */
  nextExpiresAt: string | null;
}

export async function getActivePerks(doctorId: string): Promise<ActivePerks> {
  const admin = createAdminClient();
  const nowIso = new Date().toISOString();

  const { data } = await admin
    .from('doctor_rewards_redemptions')
    .select('reward, expires_at, status')
    .eq('doctor_id', doctorId)
    .eq('status', 'active');

  const rows = data ?? [];
  const isLive = (r: { expires_at: string | null }) =>
    !r.expires_at || r.expires_at > nowIso;

  let nextExpiresAt: string | null = null;
  for (const r of rows) {
    if (r.expires_at && (!nextExpiresAt || r.expires_at < nextExpiresAt)) {
      nextExpiresAt = r.expires_at;
    }
  }

  return {
    hasApexCreditsBoost: rows.some((r) => r.reward === 'apex_credits_50' && isLive(r)),
    hasMarketplaceBoost: rows.some((r) => r.reward === 'marketplace_boost_7d' && isLive(r)),
    hasTopNutriBadge: rows.some((r) => r.reward === 'badge_top_nutri'), // permanente
    hasMasterTempUpgrade: rows.some((r) => r.reward === 'upgrade_master_30d' && isLive(r)),
    nextExpiresAt,
  };
}

// ----------------------------------------------------------------------------
// Public proof — métricas anonimizadas pro perfil público do marketplace
// ----------------------------------------------------------------------------

export interface PublicRewardsProof {
  /** Lifetime points do doctor — usa pra calcular percentil. */
  lifetimePoints: number;
  /** Percentil em relação a outros doctors (0-100). null se cohort < 5. */
  percentile: number | null;
  /** Texto humano pro display: "Top 10% em engajamento". null se não relevante. */
  badgeText: string | null;
  /** Cor pro badge baseada no percentil. */
  rgb: string;
}

/**
 * Retorna a métrica de engajamento pública do doctor (sem expor pts brutos).
 * Apenas mostra "Top X%" quando o doctor está acima de 75% — incentivo a
 * acumular sem dar passe livre de comparação direta.
 *
 * Best-effort: programa OFF retorna null silenciosamente.
 */
export async function getPublicRewardsProof(doctorId: string): Promise<PublicRewardsProof | null> {
  const admin = createAdminClient();

  const { data: row } = await admin
    .from('doctor_rewards')
    .select('lifetime_points')
    .eq('doctor_id', doctorId)
    .maybeSingle();

  if (!row) return null;

  const myPts = Number(row.lifetime_points ?? 0);
  if (myPts === 0) return null;

  // Cohort: todos os doctors com pts > 0 (sem zero-engagement)
  const { data: cohort } = await admin
    .from('doctor_rewards')
    .select('lifetime_points')
    .gt('lifetime_points', 0);

  if (!cohort || cohort.length < 5) {
    return { lifetimePoints: myPts, percentile: null, badgeText: null, rgb: '180 130 80' };
  }

  // Percentil: % de doctors com pontos MENORES que o atual
  const lower = cohort.filter((c) => Number(c.lifetime_points) < myPts).length;
  const percentile = Math.round((lower / cohort.length) * 100);

  // Threshold: só mostra badge se percentile >= 75
  let badgeText: string | null = null;
  let rgb = '180 130 80';
  if (percentile >= 90) {
    badgeText = 'Top 10% em engajamento';
    rgb = '212 245 106'; // platina
  } else if (percentile >= 75) {
    badgeText = 'Top 25% em engajamento';
    rgb = '234 179 8'; // ouro
  }

  return { lifetimePoints: myPts, percentile, badgeText, rgb };
}

// ----------------------------------------------------------------------------
// Reversão lazy de redemptions expiradas
// ----------------------------------------------------------------------------

/**
 * Marca como `consumed` redemptions cuja `expires_at` já passou.
 * Chamado dentro de `processPassiveRewards` (executa quando doctor abre saldo)
 * pra evitar custo de cron no Hobby plan.
 *
 * Caso especial — `upgrade_master_30d` expirado: se subscription_tier ainda
 * é master, e não há outra justificativa pra master ativo (subscription paga,
 * outro free_month ativo, etc), reverte pra free. Conservador: só reverte se
 * `subscription_expires_at <= now` (ou seja, sem renovação paga sobreposta).
 */
export async function expireRedemptionsAndReverse(doctorId: string): Promise<{
  expired: number;
  masterReverted: boolean;
}> {
  const admin = createAdminClient();
  const nowIso = new Date().toISOString();

  // 1. Lista redemptions ativas com expires_at no passado
  const { data: expired } = await admin
    .from('doctor_rewards_redemptions')
    .select('id, reward, expires_at')
    .eq('doctor_id', doctorId)
    .eq('status', 'active')
    .not('expires_at', 'is', null)
    .lt('expires_at', nowIso);

  if (!expired || expired.length === 0) return { expired: 0, masterReverted: false };

  // 2. Marca todas como consumed
  const ids = expired.map((r) => r.id);
  await admin
    .from('doctor_rewards_redemptions')
    .update({ status: 'consumed' })
    .in('id', ids);

  // 3. Caso especial: upgrade_master_30d expirou + subscription real está vencida
  //    → reverte pra free pra não dar Master grátis indefinidamente.
  let masterReverted = false;
  const masterTempExpired = expired.some((r) => r.reward === 'upgrade_master_30d');
  if (masterTempExpired) {
    const { data: doctor } = await admin
      .from('doctors')
      .select('subscription_tier, subscription_expires_at')
      .eq('id', doctorId)
      .maybeSingle();
    if (doctor && doctor.subscription_tier === 'master') {
      const subExpires = doctor.subscription_expires_at;
      const subStillValid = subExpires && subExpires > nowIso;
      if (!subStillValid) {
        // Sem subscription paga válida → reverte pra free
        await admin
          .from('doctors')
          .update({ subscription_tier: 'free' })
          .eq('id', doctorId);
        await admin.from('doctor_subscription_events').insert({
          doctor_id: doctorId,
          from_tier: 'master',
          to_tier: 'free',
          reason: 'expired',
          notes: 'rewards: upgrade_master_30d expirou e não há subscription paga ativa',
        });
        masterReverted = true;
      }
    }
  }

  return { expired: expired.length, masterReverted };
}
