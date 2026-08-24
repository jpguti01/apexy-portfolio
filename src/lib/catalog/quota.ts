import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import type { Tier } from '@/lib/tiers';

export const FREE_MONTHLY_ADD_CAP = 3;

export interface QuotaResult {
  allowed: boolean;
  remaining: number;
  used: number;
  resetAt: Date;
  tier: Tier;
}

function monthBounds(now = new Date()): { start: string; end: string; reset: Date } {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0));
  const reset = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0));
  return { start: start.toISOString(), end: reset.toISOString(), reset };
}

export async function checkAddToPlanQuota(
  sb: SupabaseClient<Database>,
  patientId: string
): Promise<QuotaResult> {
  const { data: patient } = await sb
    .from('patients')
    .select('id, subscription_tier')
    .eq('id', patientId)
    .maybeSingle();

  const tier = (patient?.subscription_tier as Tier) ?? 'free';
  const { start, end, reset } = monthBounds();

  if (tier === 'pro' || tier === 'master') {
    return { allowed: true, remaining: Infinity, used: 0, resetAt: reset, tier };
  }

  const { count } = await sb
    .from('daily_checkin_additions')
    .select('id', { count: 'exact', head: true })
    .eq('patient_id', patientId)
    .eq('source', 'community_catalog')
    .gte('created_at', start)
    .lte('created_at', end);

  const used = count ?? 0;
  const remaining = Math.max(0, FREE_MONTHLY_ADD_CAP - used);
  return {
    allowed: used < FREE_MONTHLY_ADD_CAP,
    remaining,
    used,
    resetAt: reset,
    tier,
  };
}
