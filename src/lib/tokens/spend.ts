// src/lib/tokens/spend.ts
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { TOKEN_COSTS } from './catalog';
import type { TokenSpendFeature, SpendResult } from './types';
import { trackEvent } from '@/lib/analytics';

const SPEND_REASON_MAP = {
  nutri_msg: 'spend_nutri_msg',
  photo_meal: 'spend_photo_meal',
  plan_regen: 'spend_plan_regen',
} as const;

export async function spendTokensWithClient(
  sb: SupabaseClient<Database>,
  patientId: string,
  feature: TokenSpendFeature
): Promise<SpendResult> {
  const cost = TOKEN_COSTS[feature];
  if (!cost) return { ok: false, cost: 0, reason: 'unknown_feature' };

  const { data: patient } = await sb
    .from('patients')
    .select('tokens_balance')
    .eq('id', patientId)
    .maybeSingle();
  if (!patient) return { ok: false, cost, reason: 'unknown_feature' };

  const balance = patient.tokens_balance ?? 0;
  if (balance < cost) return { ok: false, cost, reason: 'insufficient' };

  await sb.from('token_transactions').insert({
    patient_id: patientId,
    delta: -cost,
    reason: SPEND_REASON_MAP[feature],
    source_kind: 'feature_use',
    source_id: null,
    meta_json: { feature },
  });

  const newBalance = balance - cost;
  await sb
    .from('patients')
    .update({ tokens_balance: newBalance })
    .eq('id', patientId);

  // Telemetria: spend success — best-effort.
  try {
    await trackEvent(
      sb,
      {
        name: 'tokens_spent',
        props: { feature, delta: cost, balance_after: newBalance },
      },
      { patient_id: patientId }
    );
  } catch (err) {
    console.warn('[tokens/spend] telemetry failed', err);
  }

  return { ok: true, cost, balance_after: newBalance };
}

export async function spendTokens(
  patientId: string,
  feature: TokenSpendFeature
): Promise<SpendResult> {
  const { createClient } = await import('@/lib/supabase/server');
  const sb = await createClient();
  return spendTokensWithClient(sb, patientId, feature);
}
