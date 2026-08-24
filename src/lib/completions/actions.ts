'use server'

import { createClient } from '@/lib/supabase/server'
import { checkAchievements } from '@/lib/achievements/check'
import type { Achievement } from '@/types/achievements'
import { revalidatePath } from 'next/cache'
import { todayISO } from './queries'

async function getPatientId(): Promise<string | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: patient } = await supabase
    .from('patients')
    .select('id, profiles!inner(user_id)')
    .eq('profiles.user_id', user.id)
    .maybeSingle()

  return (patient?.id as string | undefined) ?? null
}

function revalidatePatientActivityPaths() {
  revalidatePath('/nutricao')
  revalidatePath('/treino')
  revalidatePath('/meu-plano')
  revalidatePath('/hoje')
  revalidatePath('/progresso')
  revalidatePath('/voce')
}

export interface ToggleResult {
  ok: boolean
  completed: boolean
  achievements: Achievement[]
  error?: string
}

export async function toggleMealCompletion(planMealId: string): Promise<ToggleResult> {
  const supabase = await createClient()
  const patientId = await getPatientId()
  if (!patientId) return { ok: false, completed: false, achievements: [], error: 'unauthorized' }

  const date = todayISO()

  const { data: existing } = await supabase
    .from('meal_completions')
    .select('id')
    .eq('patient_id', patientId)
    .eq('plan_meal_id', planMealId)
    .eq('date', date)
    .maybeSingle()

  if (existing) {
    const { error } = await supabase
      .from('meal_completions')
      .delete()
      .eq('id', existing.id)
    if (error) return { ok: false, completed: true, achievements: [], error: error.message }
    revalidatePatientActivityPaths()
    return { ok: true, completed: false, achievements: [] }
  }

  const { error } = await supabase
    .from('meal_completions')
    .insert({ patient_id: patientId, plan_meal_id: planMealId, date })
  if (error) return { ok: false, completed: false, achievements: [], error: error.message }

  const achievements = await checkAchievements(supabase, patientId, ['daily', 'weekly', 'milestone'])
  revalidatePatientActivityPaths()
  return { ok: true, completed: true, achievements }
}

export async function toggleWorkoutCompletion(
  planId: string,
  opts?: { title?: string; durationMin?: number | null; notes?: string | null }
): Promise<ToggleResult> {
  const supabase = await createClient()
  const patientId = await getPatientId()
  if (!patientId) return { ok: false, completed: false, achievements: [], error: 'unauthorized' }

  const date = todayISO()

  const { data: existing } = await supabase
    .from('workout_completions')
    .select('id')
    .eq('patient_id', patientId)
    .eq('plan_id', planId)
    .eq('date', date)
    .maybeSingle()

  if (existing) {
    const { error } = await supabase
      .from('workout_completions')
      .delete()
      .eq('id', existing.id)
    if (error) return { ok: false, completed: true, achievements: [], error: error.message }

    const { data: remaining } = await supabase
      .from('workout_completions')
      .select('id')
      .eq('patient_id', patientId)
      .eq('date', date)
      .limit(1)

    if ((remaining ?? []).length === 0) {
      await supabase
        .from('daily_checkins')
        .upsert(
          { patient_id: patientId, date, trained: false, source: 'app' },
          { onConflict: 'patient_id,date' },
        )
    }

    revalidatePatientActivityPaths()
    return { ok: true, completed: false, achievements: [] }
  }

  const { error } = await supabase
    .from('workout_completions')
    .insert({
      patient_id: patientId,
      plan_id: planId,
      title: opts?.title ?? 'Treino',
      duration_min: opts?.durationMin ?? null,
      notes: opts?.notes ?? null,
      date,
    })
  if (error) return { ok: false, completed: false, achievements: [], error: error.message }

  const { error: checkinError } = await supabase
    .from('daily_checkins')
    .upsert(
      { patient_id: patientId, date, trained: true, source: 'app' },
      { onConflict: 'patient_id,date' },
    )
  if (checkinError) {
    return { ok: false, completed: false, achievements: [], error: checkinError.message }
  }

  const achievements = await checkAchievements(supabase, patientId, ['daily', 'weekly', 'milestone'])
  revalidatePatientActivityPaths()
  return { ok: true, completed: true, achievements }
}
