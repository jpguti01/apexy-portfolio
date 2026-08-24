import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/doctor/page-header'
import { EvolucaoView } from './_components/evolucao-view'
import { TrendingUp } from 'lucide-react'
import { DesktopRail } from '@/components/patient/desktop-rail'
import { ContextualTutorialHint } from '@/components/academy/contextual-tutorial-hint'
import {
  WeightSparklineCard,
  LastCheckinCard,
  RecentExamsCard,
  WeekDeltaCard,
} from './_components/rail'
import {
  computeWeeklyChart,
  estimateCalories,
  startOfWeek,
  startOfMonth,
  nDaysAgo,
  ymd,
  parseYmd,
  type WeekBar,
} from '../voce/_lib/stats'
import { appDayFromOffset } from '@/lib/date/app-day'
import { formatDisplayName } from '@/lib/display/name'

export default async function ProgressoPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, name')
    .eq('user_id', user.id)
    .single()

  if (!profile) redirect('/login')

  const { data: patient } = await supabase
    .from('patients')
    .select('id, birth_date, goal, observations, height_cm')
    .eq('profile_id', profile.id)
    .maybeSingle()

  const { data: creator } = await supabase
    .from('creator_profiles')
    .select('profile_id')
    .eq('profile_id', profile.id)
    .maybeSingle()

  if (!patient && !creator) redirect('/login')

  const [evolution, weeklySnapshot, railData] = await Promise.all([
    patient
      ? loadEvolution(supabase, patient.id)
      : Promise.resolve(null),
    patient
      ? loadWeeklySnapshot(supabase, patient.id)
      : Promise.resolve(null),
    patient ? loadRailData(supabase, patient.id) : Promise.resolve(null),
  ])

  return (
    <div className="lg:grid lg:grid-cols-[1fr_320px] lg:gap-6 lg:max-w-6xl lg:mx-auto px-4 md:px-6 pb-40">
      <div data-design="2.0" className="max-w-3xl mx-auto lg:mx-0 w-full pt-8 md:pt-10">
        <PageHeader title="Progresso" subtitle="Sua evolução em um só lugar" />

        {patient && evolution ? (
          <EvolucaoView
            profileName={formatDisplayName(profile.name, '')}
            patient={{
              id: patient.id,
              birthDate: patient.birth_date ?? null,
              goal: patient.goal ?? null,
              observations: patient.observations ?? null,
              heightCm: patient.height_cm ?? null,
            }}
            evolution={evolution}
            weeklySnapshot={weeklySnapshot}
          />
        ) : (
          <EmptyEvolution />
        )}
      </div>
      {railData && (
        <DesktopRail>
          <WeightSparklineCard weights={railData.weights} />
          <LastCheckinCard checkin={railData.lastCheckin} />
          {railData.exams.length > 0 && <RecentExamsCard exams={railData.exams} />}
          <WeekDeltaCard
            weightDelta={railData.weightDelta}
            trainedDelta={railData.trainedDelta}
            hydrationDelta={railData.hydrationDelta}
          />
        </DesktopRail>
      )}
      <ContextualTutorialHint routeMatch="/progresso" />
    </div>
  )
}

async function loadRailData(supabase: SupabaseClient, patientId: string) {
  const sevenDaysAgo = appDayFromOffset(-7)
  const fourteenDaysAgo = appDayFromOffset(-14)

  const [weightsRes, lastCheckinRes, examsRes, thisWeekRes, lastWeekRes] = await Promise.all([
    supabase
      .from('daily_checkins')
      .select('date, weight_kg')
      .eq('patient_id', patientId)
      .gte('date', sevenDaysAgo)
      .order('date', { ascending: false }),
    supabase
      .from('daily_checkins')
      .select('date, weight_kg, sleep_hours, mood, trained, water_ml')
      .eq('patient_id', patientId)
      .order('date', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('lab_exams')
      .select('id, lab_name, exam_date')
      .eq('patient_id', patientId)
      .order('exam_date', { ascending: false })
      .limit(3),
    supabase
      .from('daily_checkins')
      .select('weight_kg, trained, water_ml')
      .eq('patient_id', patientId)
      .gte('date', sevenDaysAgo),
    supabase
      .from('daily_checkins')
      .select('weight_kg, trained, water_ml')
      .eq('patient_id', patientId)
      .gte('date', fourteenDaysAgo)
      .lt('date', sevenDaysAgo),
  ])

  function avgNum(rows: Array<{ [k: string]: number | boolean | null }> | null, key: string): number | null {
    const vals = (rows ?? [])
      .map((r) => r[key])
      .filter((v): v is number => typeof v === 'number')
    if (vals.length === 0) return null
    return vals.reduce((a, b) => a + b, 0) / vals.length
  }
  function trainedCount(rows: Array<{ trained: boolean | null }> | null): number {
    return (rows ?? []).filter((r) => r.trained === true).length
  }

  const thisWeight = avgNum(thisWeekRes.data, 'weight_kg')
  const lastWeight = avgNum(lastWeekRes.data, 'weight_kg')
  const weightDelta =
    thisWeight !== null && lastWeight !== null ? thisWeight - lastWeight : null

  const thisHyd = avgNum(thisWeekRes.data, 'water_ml')
  const lastHyd = avgNum(lastWeekRes.data, 'water_ml')
  const hydrationDelta = thisHyd !== null && lastHyd !== null ? thisHyd - lastHyd : null

  return {
    weights: weightsRes.data ?? [],
    lastCheckin: lastCheckinRes.data ?? null,
    exams: examsRes.data ?? [],
    weightDelta,
    trainedDelta: trainedCount(thisWeekRes.data) - trainedCount(lastWeekRes.data),
    hydrationDelta,
  }
}

function EmptyEvolution() {
  return (
    <div className="bg-app-bg2 border border-border-subtle rounded-card px-6 py-10 text-center">
      <TrendingUp size={28} className="text-text-muted mx-auto mb-3" />
      <p className="text-sm text-text-primary font-semibold">
        Ainda não há evolução para mostrar.
      </p>
      <p className="text-xs text-text-muted mt-1.5">
        Faça check-in diário para acompanhar seu progresso aqui.
      </p>
    </div>
  )
}

type SupabaseClient = Awaited<ReturnType<typeof createClient>>

async function loadEvolution(supabase: SupabaseClient, patientId: string) {
  const sixtyDaysAgoStr = appDayFromOffset(-60)

  const [checkinsResult, bodyCompsResult, plansResult, foodLogsResult] = await Promise.all([
    supabase
      .from('daily_checkins')
      .select('date, weight_kg, sleep_hours, trained, mood, water_ml')
      .eq('patient_id', patientId)
      .gte('date', sixtyDaysAgoStr)
      .order('date', { ascending: true })
      .limit(60),

    supabase
      .from('body_compositions')
      .select('recorded_at, body_fat_pct, muscle_mass_kg, visceral_fat_level')
      .eq('patient_id', patientId)
      .order('recorded_at', { ascending: false })
      .limit(10),

    supabase
      .from('nutrition_plans')
      .select('id, title, valid_from')
      .eq('patient_id', patientId)
      .order('valid_from', { ascending: false }),

    supabase
      .from('food_logs')
      .select('date')
      .eq('patient_id', patientId)
      .gte('date', sixtyDaysAgoStr),
  ])

  const foodLogsByDate: Record<string, number> = {}
  for (const row of foodLogsResult.data ?? []) {
    if (!row.date) continue
    foodLogsByDate[row.date] = (foodLogsByDate[row.date] ?? 0) + 1
  }

  return {
    checkins: checkinsResult.data ?? [],
    bodyComps: bodyCompsResult.data ?? [],
    plans: plansResult.data ?? [],
    foodLogsByDate,
  }
}

export interface WeeklySnapshot {
  weekStats: {
    minutes: number
    workouts: number
    meals: number
    calories: number
    checkins: number
    waterMl: number
  }
  monthActiveDates: string[]
  weeklyStreakWeeks: number
  activitiesInStreak: number
  chartData: WeekBar[]
}

async function loadWeeklySnapshot(
  supabase: SupabaseClient,
  patientId: string,
): Promise<WeeklySnapshot> {
  const today = new Date()
  const weekStartStr = ymd(startOfWeek(today))
  const monthStartStr = ymd(startOfMonth(today))
  const twelveWeeksAgoStr = ymd(nDaysAgo(12 * 7, today))
  const sixtyDaysAgoStr = ymd(nDaysAgo(60, today))

  const [weekWorkouts, weekMeals, monthCheckins, last12wWorkouts, recentCheckins] =
    await Promise.all([
      supabase
        .from('workout_completions')
        .select('id, duration_min, date')
        .eq('patient_id', patientId)
        .gte('date', weekStartStr),
      supabase
        .from('meal_completions')
        .select('id, date')
        .eq('patient_id', patientId)
        .gte('date', weekStartStr),
      supabase
        .from('daily_checkins')
        .select('date, trained, weight_kg, sleep_hours, mood, water_ml')
        .eq('patient_id', patientId)
        .gte('date', monthStartStr),
      supabase
        .from('workout_completions')
        .select('id, date, duration_min')
        .eq('patient_id', patientId)
        .gte('date', twelveWeeksAgoStr),
      supabase
        .from('daily_checkins')
        .select('date, trained, weight_kg, sleep_hours, mood, water_ml')
        .eq('patient_id', patientId)
        .gte('date', sixtyDaysAgoStr),
    ])

  const totalMinutes = (weekWorkouts.data ?? []).reduce(
    (acc, w) => acc + (w.duration_min ?? 0),
    0,
  )
  const workoutCount = weekWorkouts.data?.length ?? 0
  const mealsCount = weekMeals.data?.length ?? 0
  const calories = estimateCalories(totalMinutes)
  const weekCheckins = (monthCheckins.data ?? []).filter((c) => c.date >= weekStartStr)
  const checkinsCount = weekCheckins.filter(hasCheckinSignal).length
  const waterMl = weekCheckins.reduce((sum, c) => sum + (c.water_ml ?? 0), 0)

  const workoutsForChart = (last12wWorkouts.data ?? [])
    .filter((w): w is { id: string; date: string; duration_min: number | null } =>
      w.date != null,
    )
    .map((w) => ({ date: w.date, duration_min: w.duration_min }))

  const monthDates = new Set<string>()
  for (const c of monthCheckins.data ?? []) {
    if (hasCheckinSignal(c)) {
      monthDates.add(c.date)
    }
  }
  for (const w of workoutsForChart) {
    if (w.date >= monthStartStr) monthDates.add(w.date)
  }

  const checkinDates = (recentCheckins.data ?? [])
    .filter(hasCheckinSignal)
    .map((c) => c.date)
  const allActivityDates = Array.from(
    new Set([...checkinDates, ...workoutsForChart.map((w) => w.date)]),
  )
  const weeklyStreakWeeks = computeWeeklyStreak(allActivityDates)
  const cutoff = nDaysAgo(weeklyStreakWeeks * 7, today)
  const activitiesInStreak = workoutsForChart.filter(
    (w) => parseYmd(w.date) >= cutoff,
  ).length

  return {
    weekStats: {
      minutes: totalMinutes,
      workouts: workoutCount,
      meals: mealsCount,
      calories,
      checkins: checkinsCount,
      waterMl,
    },
    monthActiveDates: Array.from(monthDates),
    weeklyStreakWeeks,
    activitiesInStreak,
    chartData: computeWeeklyChart(workoutsForChart, 12),
  }
}

function hasCheckinSignal(row: {
  trained: boolean | null
  weight_kg: number | null
  sleep_hours: number | null
  mood?: number | null
  water_ml?: number | null
}): boolean {
  return Boolean(
    row.trained ||
      row.weight_kg != null ||
      row.sleep_hours != null ||
      row.mood != null ||
      (row.water_ml ?? 0) > 0,
  )
}

function computeWeeklyStreak(activityDates: string[]): number {
  if (activityDates.length === 0) return 0
  const set = new Set(activityDates)
  let weeks = 0
  const today = new Date()
  const cursor = startOfWeek(today)
  for (let i = 0; i < 104; i++) {
    let hasActivity = false
    for (let d = 0; d < 7; d++) {
      const day = new Date(cursor)
      day.setDate(cursor.getDate() + d)
      if (set.has(ymd(day))) {
        hasActivity = true
        break
      }
    }
    if (!hasActivity) {
      if (i === 0) {
        cursor.setDate(cursor.getDate() - 7)
        continue
      }
      break
    }
    weeks++
    cursor.setDate(cursor.getDate() - 7)
  }
  return weeks
}
