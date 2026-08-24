import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

export interface SpecimenContext {
  /** Métricas que alimentam os 4 setores da borda (0-1). */
  sectors: {
    checkin: number  // binary, 1 ou 0
    water: number
    training: number
    meal: number
  }
  /** Adesão geral 0-100 (alimenta brilho da aurora). */
  adherencePct: number
  /** Streak atual em dias (alimenta densidade do halo). */
  streakDays: number
  /** Best streak histórico (pra detectar paleta-recorde). */
  bestStreakDays: number
  /** Para o número central — todos os inputs do center-rotation. */
  centerInputs: {
    weightKg: number | null
    weightYesterday: number | null
    plannedTrainingMinutes: number
    trainedToday: boolean
    waterMl: number
    waterGoalMl: number
  }
  /** True quando o specimen está em modo recorde (paleta dourada/lime saturada). */
  inCelebrationMode: boolean
  /** Indica se hidratação caiu nos últimos 3 dias (alerta no halo). */
  hydrationDropAlert: boolean
}

export function computeSectorFill(done: number, total: number): number {
  if (total <= 0) return 0
  return Math.min(1, done / total)
}

export function computeAdherence(input: {
  checkinDone: boolean
  waterFill: number
  trainingFill: number
  mealFill: number
}): number {
  const w = 0.25
  return Math.round(
    ((input.checkinDone ? 1 : 0) * w +
      input.waterFill * w +
      input.trainingFill * w +
      input.mealFill * w) * 100,
  )
}

const DAY_KEYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'] as const

type WorkoutPlanExercise = {
  sets: number | null
  rest_seconds: number | null
}

function dayKeyFromISO(date: string): (typeof DAY_KEYS)[number] {
  return DAY_KEYS[new Date(`${date}T12:00:00Z`).getUTCDay()]
}

function asArray<T>(value: T[] | T | null | undefined): T[] {
  if (!value) return []
  return Array.isArray(value) ? value : [value]
}

function estimateTrainingMinutes(exercises: WorkoutPlanExercise[]): number {
  const totalSets = exercises.reduce((sum, exercise) => sum + (exercise.sets ?? 3), 0)
  if (totalSets <= 0) return 0

  const totalRestSeconds = exercises.reduce(
    (sum, exercise) => sum + (exercise.rest_seconds ?? 60),
    0,
  )
  return Math.max(1, Math.round((totalSets * 30 + totalRestSeconds) / 60))
}

interface FetcherInput {
  patientId: string
  today: string  // YYYY-MM-DD
  waterGoalMl?: number  // default 3000
}

export async function getSpecimenContext(
  supabase: SupabaseClient<Database>,
  input: FetcherInput,
): Promise<SpecimenContext> {
  const waterGoalMl = input.waterGoalMl ?? 3000
  const todayKey = dayKeyFromISO(input.today)

  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayStr = yesterday.toISOString().split('T')[0]

  const [checkinRes, mealsCompletionsRes, mealsPlanRes, workoutsCompletionsRes, todaysWorkoutPlanRes, checkinsHistoryRes, yesterdayCheckinRes] = await Promise.all([
    supabase
      .from('daily_checkins')
      .select('weight_kg, water_ml, trained')
      .eq('patient_id', input.patientId)
      .eq('date', input.today)
      .maybeSingle(),
    supabase
      .from('meal_completions')
      .select('id', { count: 'exact', head: true })
      .eq('patient_id', input.patientId)
      .eq('date', input.today),
    supabase
      .from('nutrition_plans')
      .select('id, nutrition_plan_meals(id)')
      .eq('patient_id', input.patientId)
      .lte('valid_from', input.today)
      .or(`valid_until.is.null,valid_until.gte.${input.today}`)
      .order('valid_from', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('workout_completions')
      .select('id', { count: 'exact', head: true })
      .eq('patient_id', input.patientId)
      .eq('date', input.today),
    supabase
      .from('workout_plans')
      .select('id, workout_plan_exercises(sets, rest_seconds)')
      .eq('patient_id', input.patientId)
      .eq('day_of_week', todayKey)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('daily_checkins')
      .select('date, water_ml')
      .eq('patient_id', input.patientId)
      .order('date', { ascending: false })
      .limit(7),
    supabase
      .from('daily_checkins')
      .select('weight_kg')
      .eq('patient_id', input.patientId)
      .eq('date', yesterdayStr)
      .maybeSingle(),
  ])

  const todayCheckin = checkinRes.data
  const mealsDone = mealsCompletionsRes.count ?? 0
  const mealsTotal = mealsPlanRes.data?.nutrition_plan_meals?.length ?? 5
  const workoutsDone = workoutsCompletionsRes.count ?? 0
  const trainedToday = workoutsDone > 0 || todayCheckin?.trained === true
  const waterMl = todayCheckin?.water_ml ?? 0
  const todayWorkoutExercises = asArray(
    todaysWorkoutPlanRes.data?.workout_plan_exercises as WorkoutPlanExercise[] | null | undefined,
  )
  const plannedTrainingMinutes = trainedToday ? 0 : estimateTrainingMinutes(todayWorkoutExercises)

  const sectors = {
    checkin: todayCheckin ? 1 : 0,
    water: computeSectorFill(waterMl, waterGoalMl),
    training: trainedToday ? 1 : 0,
    meal: computeSectorFill(mealsDone, mealsTotal),
  }

  const adherencePct = computeAdherence({
    checkinDone: !!todayCheckin,
    waterFill: sectors.water,
    trainingFill: sectors.training,
    mealFill: sectors.meal,
  })

  const checkinDates = (checkinsHistoryRes.data ?? []).map((c) => c.date)
  const streakDays = computeStreakDays(checkinDates)

  // v1: best = current. Refinar em 2B se quisermos histórico.
  const bestStreakDays = streakDays

  const recent3 = (checkinsHistoryRes.data ?? []).slice(0, 3)
  const avg3 = recent3.length === 3
    ? recent3.reduce((a, c) => a + (c.water_ml ?? 0), 0) / 3
    : waterGoalMl
  const hydrationDropAlert = avg3 < waterGoalMl * 0.5

  const inCelebrationMode = adherencePct === 100 ||
    streakDays === 7 || streakDays === 14 || streakDays === 30

  return {
    sectors,
    adherencePct,
    streakDays,
    bestStreakDays,
    centerInputs: {
      weightKg: todayCheckin?.weight_kg ?? null,
      weightYesterday: yesterdayCheckinRes.data?.weight_kg ?? null,
      plannedTrainingMinutes,
      trainedToday,
      waterMl,
      waterGoalMl,
    },
    inCelebrationMode,
    hydrationDropAlert,
  }
}

function computeStreakDays(dates: string[]): number {
  if (dates.length === 0) return 0
  const set = new Set(dates)
  const today = new Date()
  let streak = 0
  for (let i = 1; i < 365; i++) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    const key = d.toISOString().split('T')[0]
    if (set.has(key)) {
      streak++
    } else {
      break
    }
  }
  return streak
}
