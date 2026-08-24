import type { SupabaseClient } from '@supabase/supabase-js'
import { appDay } from '@/lib/date/app-day'

export function todayISO(): string {
  return appDay()
}

export interface TodayCompletions {
  mealIds: Set<string>
  workoutPlanIds: Set<string>
  avulsoCount: number
}

export async function getTodayCompletions(
  supabase: SupabaseClient,
  patientId: string
): Promise<TodayCompletions> {
  const date = todayISO()

  const [mealsRes, workoutsRes] = await Promise.all([
    supabase
      .from('meal_completions')
      .select('plan_meal_id')
      .eq('patient_id', patientId)
      .eq('date', date),
    supabase
      .from('workout_completions')
      .select('plan_id')
      .eq('patient_id', patientId)
      .eq('date', date),
  ])

  const mealIds = new Set<string>(
    (mealsRes.data ?? [])
      .map((r) => r.plan_meal_id as string | null)
      .filter((x): x is string => !!x)
  )

  const workoutPlanIds = new Set<string>()
  let avulsoCount = 0
  for (const row of workoutsRes.data ?? []) {
    const pid = (row as { plan_id: string | null }).plan_id
    if (pid) workoutPlanIds.add(pid)
    else avulsoCount += 1
  }

  return { mealIds, workoutPlanIds, avulsoCount }
}
