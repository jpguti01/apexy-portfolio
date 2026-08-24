import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import type { CompletionCheck, PatientQuestState } from './types'
import { evaluatePredicate } from './predicate'
import { creditQuestReward } from './reward'

export async function maybeCompleteQuest(
  supabaseAdmin: SupabaseClient<Database>,
  questId: string,
  predicate: CompletionCheck,
  state: PatientQuestState,
  rewardTokens: number,
  patientId: string,
): Promise<{ completed: boolean }> {
  const { data: current } = await supabaseAdmin
    .from('daily_quests')
    .select('status')
    .eq('id', questId)
    .maybeSingle()

  if (!current || current.status !== 'pending') {
    return { completed: false }
  }

  const fired = evaluatePredicate(predicate, state)
  if (!fired) return { completed: false }

  const { error: updErr } = await supabaseAdmin
    .from('daily_quests')
    .update({
      status: 'completed',
      completed_at: new Date().toISOString(),
    })
    .eq('id', questId)
    .eq('status', 'pending')

  if (updErr) {
    console.error('[quests] complete update failed', updErr)
    return { completed: false }
  }

  try {
    await creditQuestReward(supabaseAdmin, patientId, rewardTokens, questId)
  } catch (err) {
    console.error('[quests] reward credit failed', err)
  }

  return { completed: true }
}
