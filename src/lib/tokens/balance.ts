// src/lib/tokens/balance.ts
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

export interface BalanceSnapshot {
  balance: number;
  earned_30d: number;
  recalc_at: string | null;
}

export async function getBalanceWithClient(
  sb: SupabaseClient<Database>,
  patientId: string
): Promise<BalanceSnapshot> {
  const { data } = await sb
    .from('patients')
    .select('tokens_balance, tokens_earned_30d, tokens_30d_recalc_at')
    .eq('id', patientId)
    .maybeSingle();
  if (!data) return { balance: 0, earned_30d: 0, recalc_at: null };
  return {
    balance: data.tokens_balance ?? 0,
    earned_30d: data.tokens_earned_30d ?? 0,
    recalc_at: data.tokens_30d_recalc_at ?? null,
  };
}

export async function recompute30dCapWithClient(
  sb: SupabaseClient<Database>,
  patientId: string
): Promise<number> {
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const { data } = await sb
    .from('token_transactions')
    .select('delta')
    .eq('patient_id', patientId)
    .gte('created_at', cutoff)
    .gt('delta', 0);
  const sum = (data ?? []).reduce((a, r) => a + (r.delta ?? 0), 0);

  await sb
    .from('patients')
    .update({ tokens_earned_30d: sum, tokens_30d_recalc_at: new Date().toISOString() })
    .eq('id', patientId);

  return sum;
}

export async function getBalance(patientId: string): Promise<BalanceSnapshot> {
  const { createClient } = await import('@/lib/supabase/server');
  const sb = await createClient();
  return getBalanceWithClient(sb, patientId);
}

export async function recompute30dCap(patientId: string): Promise<number> {
  const { createClient } = await import('@/lib/supabase/server');
  const sb = await createClient();
  return recompute30dCapWithClient(sb, patientId);
}
