import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

export interface VitalsContext {
  sleepHours: number | null
  sleepScore: number | null
  hrRestBpm: number | null
  recoveryScore: number | null
  steps: number | null
  /** Slug do provider quando dado veio de sensor. Null = manual. */
  dataOrigin: string | null
}

const STEPS_DEFAULT_GOAL = 10000

/**
 * Lê os dados de wearable do dia para um paciente.
 * Retorna null se não há check-in pra hoje OU se nenhum campo de wearable está preenchido.
 *
 * Junction handler atual persiste apenas weight_kg/sleep_hours/trained.
 * Os campos sleep_score/hr_rest_bpm/recovery_score/steps ficam vazios em v1
 * — futuras extensões do handler vão preenchê-los. UI degrada graciosamente
 * (campos null = não renderiza no painel).
 */
export async function getVitalsForToday(
  supabase: SupabaseClient<Database>,
  patientId: string,
  today: string,
): Promise<VitalsContext | null> {
  const { data } = await supabase
    .from('daily_checkins')
    .select('sleep_hours, sleep_score, hr_rest_bpm, recovery_score, steps, data_origin')
    .eq('patient_id', patientId)
    .eq('date', today)
    .maybeSingle()

  if (!data) return null

  const hasAnyVital =
    data.sleep_hours !== null ||
    data.sleep_score !== null ||
    data.hr_rest_bpm !== null ||
    data.recovery_score !== null ||
    data.steps !== null

  if (!hasAnyVital) return null

  return {
    sleepHours: data.sleep_hours,
    sleepScore: data.sleep_score,
    hrRestBpm: data.hr_rest_bpm,
    recoveryScore: data.recovery_score,
    steps: data.steps,
    dataOrigin: data.data_origin,
  }
}

export function getStepsGoal(): number {
  return STEPS_DEFAULT_GOAL
}
