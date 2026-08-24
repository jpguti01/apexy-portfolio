// src/lib/tokens/milestones.ts
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { MILESTONES } from './catalog';
import type { MilestoneCode } from './types';
import { trackEvent } from '@/lib/analytics';

export interface ApplyRewardResult {
  ok: boolean;
  reason?: string;
  reward_kind?: string;
  reward_value?: number;
}

export async function applyRewardWithClient(
  sb: SupabaseClient<Database>,
  patientId: string,
  milestoneCode: MilestoneCode,
  sourceId: string | null
): Promise<ApplyRewardResult> {
  const cfg = MILESTONES[milestoneCode];
  if (!cfg) return { ok: false, reason: 'unknown_milestone' };

  // 1. Insere milestone_claim (UNIQUE constraint protege contra duplicação)
  const expiresAt = cfg.expires_in_days
    ? new Date(Date.now() + cfg.expires_in_days * 24 * 60 * 60 * 1000).toISOString()
    : null;

  const { error: claimErr } = await sb.from('milestone_claims').insert({
    patient_id: patientId,
    milestone_code: milestoneCode,
    reward_kind: cfg.reward_kind,
    reward_value: cfg.reward_value,
    source_id: sourceId,
    expires_at: expiresAt,
  });
  if (claimErr) return { ok: false, reason: 'already_claimed_or_db_error' };

  // 2. Aplica reward — apenas pro_days entra em subscription
  if (cfg.reward_kind === 'pro_days') {
    const { data: patient } = await sb
      .from('patients')
      .select('subscription_tier, subscription_expires_at')
      .eq('id', patientId)
      .maybeSingle();
    if (!patient) return { ok: false, reason: 'no_patient' };

    const days = cfg.reward_value;
    const now = new Date();
    const currentExp = patient.subscription_expires_at
      ? new Date(patient.subscription_expires_at)
      : null;
    const baseDate =
      currentExp && currentExp.getTime() > now.getTime() ? currentExp : now;
    const newExp = new Date(baseDate.getTime() + days * 24 * 60 * 60 * 1000);

    const updates: Database['public']['Tables']['patients']['Update'] = {
      subscription_expires_at: newExp.toISOString(),
    };
    if (patient.subscription_tier === 'free') {
      updates.subscription_tier = 'pro';
      updates.subscription_started_at = now.toISOString();
    }

    await sb.from('patients').update(updates).eq('id', patientId);

    await sb.from('subscription_events').insert({
      patient_id: patientId,
      from_tier: patient.subscription_tier,
      to_tier: patient.subscription_tier === 'free' ? 'pro' : patient.subscription_tier,
      reason: 'reward',
      notes: `milestone:${milestoneCode} +${days} dias`,
    });
  }
  // marketplace_coupon — só fica em milestone_claims, sem apply extra
  // (cron de expiry cuida do `expires_at`).

  // Telemetria: milestone unlocked — best-effort.
  try {
    await trackEvent(
      sb,
      {
        name: 'milestone_unlocked',
        props: {
          milestone_code: milestoneCode,
          reward_kind: cfg.reward_kind,
          reward_value: cfg.reward_value,
          source_id: sourceId,
        },
      },
      { patient_id: patientId }
    );
  } catch (err) {
    console.warn('[tokens/applyReward] telemetry failed', err);
  }

  return { ok: true, reward_kind: cfg.reward_kind, reward_value: cfg.reward_value };
}

// Avaliadores específicos por milestone.

export async function evaluatePublishingStreakWithClient(
  sb: SupabaseClient<Database>,
  patientProfileId: string
): Promise<{ qualifies: boolean; weeks_count: number }> {
  const cutoff = new Date(Date.now() - 28 * 24 * 60 * 60 * 1000).toISOString();
  const { data } = await sb
    .from('content_items')
    .select('created_at, kind')
    .eq('creator_id', patientProfileId)
    .in('kind', ['recipe', 'workout'])
    .eq('status', 'published')
    .gte('created_at', cutoff);

  const items = data ?? [];
  // Agrupa por semana (lookback 4 semanas).
  const weeks: Map<number, number> = new Map();
  for (const it of items) {
    const weekIdx = Math.floor(
      (Date.now() - new Date(it.created_at).getTime()) / (7 * 24 * 60 * 60 * 1000)
    );
    if (weekIdx < 0 || weekIdx >= 4) continue;
    weeks.set(weekIdx, (weeks.get(weekIdx) ?? 0) + 1);
  }
  // Cada uma das 4 semanas precisa >= 2
  let qualifyingWeeks = 0;
  for (let w = 0; w < 4; w++) {
    if ((weeks.get(w) ?? 0) >= 2) qualifyingWeeks++;
  }
  return {
    qualifies: qualifyingWeeks >= 4,
    weeks_count: qualifyingWeeks,
  };
}

export async function evaluatePublicationSavesMilestoneWithClient(
  sb: SupabaseClient<Database>,
  publicationId: string,
  cleanCount: number,
  authorPatientId: string
): Promise<void> {
  // pub_100_saves: claim quando count limpo cruza 100 pela primeira vez
  if (cleanCount < 100) return;
  await applyRewardWithClient(sb, authorPatientId, 'pub_100_saves', publicationId);

  // publication_saves_10x: credit a cada múltiplo de 10 cruzado
  // — idempotência: meta_json.threshold_count na transaction
  // (executado pelo caller após ter creditado as anteriores)
}

export async function evaluateActiveReferralsWithClient(
  sb: SupabaseClient<Database>,
  referrerPatientId: string
): Promise<{ active_count: number; pro_count: number }> {
  // Busca todos os referrals convertidos do referrer
  const { data: refs } = await sb
    .from('referrals')
    .select('id, referred_id')
    .eq('referrer_id', referrerPatientId)
    .eq('status', 'converted');

  if (!refs?.length) return { active_count: 0, pro_count: 0 };

  let active = 0;
  let pro = 0;
  for (const r of refs) {
    // active = >= 7 check-ins em dias distintos
    const { data: checkins } = await sb
      .from('daily_checkins')
      .select('date')
      .eq('patient_id', r.referred_id);
    const distinctDays = new Set((checkins ?? []).map((c) => c.date)).size;
    if (distinctDays >= 7) active++;

    // pro
    const { data: refTier } = await sb
      .from('patients')
      .select('subscription_tier')
      .eq('id', r.referred_id)
      .maybeSingle();
    if (
      refTier?.subscription_tier === 'pro' ||
      refTier?.subscription_tier === 'master'
    )
      pro++;
  }
  return { active_count: active, pro_count: pro };
}

export async function evaluateMilestonesForPatient(
  sb: SupabaseClient<Database>,
  patientId: string
): Promise<MilestoneCode[]> {
  const unlocked: MilestoneCode[] = [];

  // 1. four_weeks_publishing
  const { data: patient } = await sb
    .from('patients')
    .select('profile_id')
    .eq('id', patientId)
    .maybeSingle();
  if (patient?.profile_id) {
    const ps = await evaluatePublishingStreakWithClient(sb, patient.profile_id);
    if (ps.qualifies) {
      const r = await applyRewardWithClient(sb, patientId, 'four_weeks_publishing', null);
      if (r.ok) unlocked.push('four_weeks_publishing');
    }
  }

  // 2. three_active_referrals + one_pro_referral
  const refs = await evaluateActiveReferralsWithClient(sb, patientId);
  if (refs.active_count >= 3) {
    const r = await applyRewardWithClient(sb, patientId, 'three_active_referrals', null);
    if (r.ok) unlocked.push('three_active_referrals');
  }
  if (refs.pro_count >= 1) {
    // Per-referral: source_id = referral_id do primeiro Pro ainda não claimed
    // Simplificação: source_id = patientId composto com count
    const r = await applyRewardWithClient(
      sb,
      patientId,
      'one_pro_referral',
      `pro-${refs.pro_count}`
    );
    if (r.ok) unlocked.push('one_pro_referral');
  }

  return unlocked;
}
