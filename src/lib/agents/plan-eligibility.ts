import type { SupabaseClient } from '@supabase/supabase-js';
import { effectiveTier, type Tier } from '@/lib/tiers';
import { untyped } from '@/lib/supabase/untyped';

type DoctorPlanRow = {
  id: string;
  subscription_tier: string | null;
  subscription_expires_at: string | null;
};

type LegacyAssistantSubscriptionRow = {
  doctor_id: string;
  status: string;
  current_period_end: string | null;
};

function normalizeTier(tier: string | null | undefined): Tier {
  return tier === 'pro' || tier === 'master' ? tier : 'free';
}

export function isActiveLegacyAssistantSubscription(
  subscription: Pick<LegacyAssistantSubscriptionRow, 'status' | 'current_period_end'>,
  nowMs = Date.now(),
): boolean {
  if (subscription.status === 'canceled') return false;
  if (subscription.current_period_end && new Date(subscription.current_period_end).getTime() < nowMs) {
    return false;
  }
  return subscription.status === 'active'
    || subscription.status === 'trialing'
    || subscription.status === 'past_due';
}

export async function getActiveAgentSubscriberDoctorIds(
  supabase: SupabaseClient,
): Promise<Set<string>> {
  const sbAny = untyped(supabase);

  const [doctorsRes, legacySubsRes] = await Promise.all([
    sbAny
      .from('doctors')
      .select('id, subscription_tier, subscription_expires_at')
      .limit(5000),
    sbAny
      .from('doctor_subscriptions')
      .select('doctor_id, status, current_period_end')
      .eq('plan', 'assistente')
      .limit(2000),
  ]);

  const doctorIds = new Set<string>();
  for (const doctor of (doctorsRes.data as DoctorPlanRow[] | null) ?? []) {
    const tier = effectiveTier(normalizeTier(doctor.subscription_tier), doctor.subscription_expires_at);
    if (tier !== 'free') doctorIds.add(doctor.id);
  }

  for (const subscription of (legacySubsRes.data as LegacyAssistantSubscriptionRow[] | null) ?? []) {
    if (isActiveLegacyAssistantSubscription(subscription)) {
      doctorIds.add(subscription.doctor_id);
    }
  }

  return doctorIds;
}
