import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import { computeSaveCost } from './pricing'

interface ExecuteResult {
  ok: boolean
  reason?: 'patient_not_found' | 'race_condition' | 'token_debit_failed' | 'checkin_create_failed'
  cost?: number
  newBalance?: number
}

export async function executeStreakSave(
  supabaseAdmin: SupabaseClient<Database>,
  input: { patientId: string; yesterdayDate: string },
): Promise<ExecuteResult> {
  const { data: patient } = await supabaseAdmin
    .from('patients')
    .select('id, tokens_balance, streak_saves_used_count, streak_saves_quota_month')
    .eq('id', input.patientId)
    .maybeSingle()

  if (!patient) return { ok: false, reason: 'patient_not_found' }

  const currentMonth = new Date().toISOString().slice(0, 7)
  const sameMonth = patient.streak_saves_quota_month === currentMonth
  const usedCount = sameMonth ? (patient.streak_saves_used_count ?? 0) : 0

  const cost = computeSaveCost(usedCount)
  const balance = patient.tokens_balance ?? 0

  if (balance < cost) {
    return { ok: false, reason: 'token_debit_failed', cost }
  }

  const { error: ckErr } = await supabaseAdmin
    .from('daily_checkins')
    .upsert(
      {
        patient_id: input.patientId,
        date: input.yesterdayDate,
        source: 'streak_save',
      },
      { onConflict: 'patient_id,date', ignoreDuplicates: true },
    )

  if (ckErr) {
    console.error('[streak-save] checkin upsert failed', ckErr)
    return { ok: false, reason: 'checkin_create_failed' }
  }

  const { error: txErr } = await supabaseAdmin
    .from('token_transactions')
    .insert({
      patient_id: input.patientId,
      delta: -cost,
      reason: 'admin_revoke',
      source_kind: 'streak_save',
      source_id: input.yesterdayDate,
      meta_json: { saved_date: input.yesterdayDate, was_nth_save_of_month: usedCount + 1 },
    })

  if (txErr) {
    console.error('[streak-save] token_transactions insert failed', txErr)
    return { ok: false, reason: 'token_debit_failed' }
  }

  const newBalance = balance - cost
  const newUsedCount = usedCount + 1
  const { error: updErr } = await supabaseAdmin
    .from('patients')
    .update({
      tokens_balance: newBalance,
      streak_saves_used_count: newUsedCount,
      streak_saves_quota_month: currentMonth,
    })
    .eq('id', input.patientId)

  if (updErr) {
    console.error('[streak-save] patient update failed', updErr)
    return { ok: false, reason: 'race_condition' }
  }

  await supabaseAdmin
    .from('streak_save_events')
    .insert({
      patient_id: input.patientId,
      saved_date: input.yesterdayDate,
      cost_tokens: cost,
      was_nth_save_of_month: newUsedCount,
    })

  return { ok: true, cost, newBalance }
}
