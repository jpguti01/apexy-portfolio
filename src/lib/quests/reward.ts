import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

/**
 * Credita tokens ao paciente como recompensa de quest.
 *
 * Usa o pattern existente do sistema de tokens (token_transactions + patients.tokens_balance).
 * Bypassa earnTokens caps logic — quest é one-shot governada por questId.
 *
 * Reason: 'admin_grant' (valid TokenReason). source_kind: 'quest_reward'. source_id: questId.
 */
export async function creditQuestReward(
  supabaseAdmin: SupabaseClient<Database>,
  patientId: string,
  amount: number,
  questId: string,
): Promise<void> {
  // Read current balance
  const { data: patient } = await supabaseAdmin
    .from('patients')
    .select('tokens_balance, tokens_earned_30d')
    .eq('id', patientId)
    .maybeSingle()

  if (!patient) {
    console.error('[quests/reward] patient not found', patientId)
    return
  }

  // Insert ledger row
  const { error: txErr } = await supabaseAdmin
    .from('token_transactions')
    .insert({
      patient_id: patientId,
      delta: amount,
      reason: 'admin_grant',
      source_kind: 'quest_reward',
      source_id: questId,
      meta_json: {},
    })

  if (txErr) {
    console.error('[quests/reward] token_transactions insert failed', txErr)
    return
  }

  // Update balance
  const newBalance = (patient.tokens_balance ?? 0) + amount
  const earned30d = (patient.tokens_earned_30d ?? 0) + amount

  await supabaseAdmin
    .from('patients')
    .update({ tokens_balance: newBalance, tokens_earned_30d: earned30d })
    .eq('id', patientId)
}
