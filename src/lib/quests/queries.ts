import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import type { QuestForUI, CompletionCheck, QuestCategory, QuestDifficulty } from './types'

export async function getTodayQuest(
  supabase: SupabaseClient<Database>,
  patientId: string,
  today: string,
): Promise<{ ui: QuestForUI; predicate: CompletionCheck; raw: { id: string; status: string; reward_tokens: number } } | null> {
  const { data: row } = await supabase
    .from('daily_quests')
    .select(`
      id, date, status, reward_tokens, completed_at, template_id, ai_title, ai_description, ai_completion_check,
      template:quest_templates(slug, title, description, difficulty, category, completion_check)
    `)
    .eq('patient_id', patientId)
    .eq('date', today)
    .maybeSingle()

  if (!row) return null

  const tpl = Array.isArray(row.template) ? row.template[0] : row.template

  const title = tpl?.title ?? row.ai_title ?? 'Missão de hoje'
  const description = tpl?.description ?? row.ai_description ?? ''
  const difficulty = (tpl?.difficulty ?? 'medium') as QuestDifficulty
  const category = (tpl?.category ?? 'multi') as QuestCategory
  const predicate = (tpl?.completion_check ?? row.ai_completion_check) as unknown as CompletionCheck

  return {
    ui: {
      id: row.id,
      title,
      description,
      difficulty,
      rewardTokens: row.reward_tokens,
      category,
      status: row.status as QuestForUI['status'],
      completedAt: row.completed_at,
    },
    predicate,
    raw: { id: row.id, status: row.status, reward_tokens: row.reward_tokens },
  }
}

export async function getRecentTemplateSlugs(
  supabase: SupabaseClient<Database>,
  patientId: string,
  daysBack = 14,
): Promise<string[]> {
  const since = new Date()
  since.setDate(since.getDate() - daysBack)
  const sinceStr = since.toISOString().split('T')[0]

  const { data } = await supabase
    .from('daily_quests')
    .select('template:quest_templates(slug)')
    .eq('patient_id', patientId)
    .gte('date', sinceStr)
    .not('template_id', 'is', null)

  if (!data) return []

  return data
    .map((r) => {
      const t = Array.isArray(r.template) ? r.template[0] : r.template
      return t?.slug ?? null
    })
    .filter((s): s is string => s !== null)
}
