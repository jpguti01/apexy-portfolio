import type { SupabaseClient } from '@supabase/supabase-js'
import { periodKey, periodDateRange, type Scope } from './period'

export type ChallengeIcon = 'water' | 'utensils' | 'dumbbell' | 'flame' | 'heart' | 'moon' | 'trophy'

export type ChallengeMetric =
  | 'water_ml_today'
  | 'meals_completed_today'
  | 'workouts_week'
  | 'checkin_days_week'
  | 'sleep_7h_days_week'
  | 'hydration_days_month'

export interface ChallengeRow {
  id: string
  slug: string
  scope: Scope
  title: string
  description: string
  icon: ChallengeIcon
  metric: ChallengeMetric
  target_value: number
  reward_xp: number
  sort_order: number
}

export interface UserChallenge {
  id: string
  challenge: ChallengeRow
  joined: boolean
  current: number
  progress: number       // 0..1
  completed: boolean
  periodKey: string
}

const HYDRATION_GOAL_ML = 3000
const SLEEP_THRESHOLD_H = 7

interface MetricsCtx {
  waterMlToday: number
  mealsDoneToday: number
  workoutsWeek: number
  checkinDaysWeek: number
  sleep7hDaysWeek: number
  hydrationDaysMonth: number
}

async function loadMetrics(sb: SupabaseClient, patientId: string): Promise<MetricsCtx> {
  const dayR = periodDateRange('daily')
  const weekR = periodDateRange('weekly')
  const monthR = periodDateRange('monthly')

  const [todayCheckin, weekCheckins, monthCheckins, weekWorkouts, todayMeals] = await Promise.all([
    sb.from('daily_checkins')
      .select('water_ml')
      .eq('patient_id', patientId)
      .eq('date', dayR.start)
      .maybeSingle(),
    sb.from('daily_checkins')
      .select('date, sleep_hours')
      .eq('patient_id', patientId)
      .gte('date', weekR.start)
      .lt('date', weekR.endExclusive),
    sb.from('daily_checkins')
      .select('water_ml')
      .eq('patient_id', patientId)
      .gte('date', monthR.start)
      .lt('date', monthR.endExclusive),
    sb.from('workout_completions')
      .select('id', { count: 'exact', head: true })
      .eq('patient_id', patientId)
      .gte('date', weekR.start)
      .lt('date', weekR.endExclusive),
    sb.from('meal_completions')
      .select('id', { count: 'exact', head: true })
      .eq('patient_id', patientId)
      .eq('date', dayR.start),
  ])

  const waterMlToday = (todayCheckin.data?.water_ml as number | null) ?? 0
  const mealsDoneToday = todayMeals.count ?? 0
  const workoutsWeek = weekWorkouts.count ?? 0

  const weekRows = (weekCheckins.data ?? []) as Array<{ date: string; sleep_hours: number | null }>
  const checkinDaysWeek = new Set(weekRows.map((r) => r.date)).size
  const sleep7hDaysWeek = weekRows.filter((r) => (r.sleep_hours ?? 0) >= SLEEP_THRESHOLD_H).length

  const monthRows = (monthCheckins.data ?? []) as Array<{ water_ml: number | null }>
  const hydrationDaysMonth = monthRows.filter((r) => (r.water_ml ?? 0) >= HYDRATION_GOAL_ML).length

  return { waterMlToday, mealsDoneToday, workoutsWeek, checkinDaysWeek, sleep7hDaysWeek, hydrationDaysMonth }
}

function metricValue(metric: ChallengeMetric, m: MetricsCtx, mealsTotalToday?: number): number {
  switch (metric) {
    case 'water_ml_today': return m.waterMlToday
    case 'meals_completed_today': return m.mealsDoneToday
    case 'workouts_week': return m.workoutsWeek
    case 'checkin_days_week': return m.checkinDaysWeek
    case 'sleep_7h_days_week': return m.sleep7hDaysWeek
    case 'hydration_days_month': return m.hydrationDaysMonth
    default: return 0
  }
  void mealsTotalToday
}

export async function getUserChallenges(
  sb: SupabaseClient,
  patientId: string
): Promise<UserChallenge[]> {
  const [{ data: catalog }, { data: joined }, metrics] = await Promise.all([
    sb.from('challenges')
      .select('id, slug, scope, title, description, icon, metric, target_value, reward_xp, sort_order')
      .eq('active', true)
      .order('sort_order', { ascending: true }),
    sb.from('user_challenges')
      .select('id, challenge_id, period_key, completed_at')
      .eq('patient_id', patientId),
    loadMetrics(sb, patientId),
  ])

  const rows = (catalog ?? []) as ChallengeRow[]
  let userRows = (joined ?? []) as Array<{
    id: string
    challenge_id: string
    period_key: string
    completed_at: string | null
  }>

  // Auto-enrollment: paciente é inscrito automaticamente em todos os desafios
  // ativos do período corrente. UNIQUE (patient_id, challenge_id, period_key)
  // garante idempotência — re-runs não duplicam.
  const missing: { challenge_id: string; period_key: string }[] = []
  for (const c of rows) {
    const pk = periodKey(c.scope)
    const exists = userRows.some((u) => u.challenge_id === c.id && u.period_key === pk)
    if (!exists) missing.push({ challenge_id: c.id, period_key: pk })
  }
  if (missing.length > 0) {
    const { data: inserted } = await sb
      .from('user_challenges')
      .insert(
        missing.map((m) => ({
          patient_id: patientId,
          challenge_id: m.challenge_id,
          period_key: m.period_key,
        }))
      )
      .select('id, challenge_id, period_key, completed_at')
    if (inserted) userRows = [...userRows, ...inserted]
  }

  return rows.map((c) => {
    const pk = periodKey(c.scope)
    const ur = userRows.find((u) => u.challenge_id === c.id && u.period_key === pk)
    const current = metricValue(c.metric, metrics)
    const target = Number(c.target_value)
    const pct = Math.max(0, Math.min(1, current / target))
    return {
      id: ur?.id ?? '',
      challenge: { ...c, target_value: target },
      joined: true, // sempre true após auto-enrollment
      current,
      progress: pct,
      completed: !!ur?.completed_at || pct >= 1,
      periodKey: pk,
    }
  })
}
