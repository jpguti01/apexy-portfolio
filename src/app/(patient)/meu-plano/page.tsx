import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getTodayCompletions } from '@/lib/completions/queries'
import { getSpecialistContext } from '@/lib/specialist/data'
import { SpecialistAttribution } from '@/components/patient/specialist'
import { PlanTabs } from './_components/plan-tabs'
import { PlanHero } from './_components/plan-hero'
import { DesktopRail } from '@/components/patient/desktop-rail'
import {
  NextMealCard,
  NextWorkoutCard,
  StreakRingCard,
  MasterReviewCard,
  PersonalRecordsCard,
  WorkoutVolumeCard,
  SubstitutionRailCard,
} from './_components/rail'
import {
  HydrationRingCard,
  PhotoMealButton,
} from '@/app/(patient)/nutricao/_components/rail'
import { getTierForLevel } from '@/lib/achievements/tiers'
import type { DayType, DayTargets } from '@/components/patient/day-type-switcher'
import type { AlertItem } from '@/components/patient/alerts-banner'
import type { ShoppingCategory } from '@/components/patient/shopping-list-grid'
import type { Tier } from '@/lib/tiers'
import { StarterProgramExpired } from '@/components/patient/starter-program-expired'
import { appDay, appDayFromOffset, shiftAppDay } from '@/lib/date/app-day'
import { formatDisplayName } from '@/lib/display/name'

const DAY_OF_WEEK_KEYS = [
  'dom',
  'seg',
  'ter',
  'qua',
  'qui',
  'sex',
  'sab',
] as const

type Tab = 'resumo' | 'dieta' | 'treino'

function parseTab(raw: string | string[] | undefined): Tab {
  if (raw === 'dieta' || raw === 'treino') return raw
  return 'resumo'
}

export default async function MeuPlanoPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  const params = await searchParams
  const activeTab = parseTab(params.tab)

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
    .select(
      'id, birth_date, goal, observations, subscription_tier, level, master_consultations_quota_month',
    )
    .eq('profile_id', profile.id)
    .single()
  if (!patient) redirect('/login')

  const tier = (patient.subscription_tier ?? 'free') as Tier

  const specialistCtx = tier === 'master'
    ? await getSpecialistContext(supabase, patient.id)
    : null

  const today = appDay()
  const weekAgoISO = appDayFromOffset(-7)
  const weekAgo = new Date(`${weekAgoISO}T00:00:00-03:00`)

  const [
    planResult,
    workoutsResult,
    completionsResult,
    checkinsResult,
    bodyCompResult,
    starterResult,
  ] = await Promise.all([
    supabase
      .from('nutrition_plans')
      .select(`
        id, title, source, valid_from, valid_until, generated_at,
        day_targets_json, alerts_json, shopping_list_json,
        nutrition_plan_meals (
          id, meal_type, time, foods_json, sort_order, observations
        )
      `)
      .eq('patient_id', patient.id)
      .lte('valid_from', today)
      .or(`valid_until.is.null,valid_until.gte.${today}`)
      .order('valid_from', { ascending: false })
      .limit(8),

    supabase
      .from('workout_plans')
      .select(`
        id, title, description, created_at, day_of_week,
        workout_plan_exercises (
          id, name, sets, reps, rest_seconds, notes, sort_order
        )
      `)
      .eq('patient_id', patient.id)
      .order('created_at', { ascending: false }),

    supabase
      .from('workout_completions')
      .select('id, title, plan_id, duration_min, notes, completed_at, logs_json')
      .eq('patient_id', patient.id)
      .order('completed_at', { ascending: false })
      .limit(20),

    supabase
      .from('daily_checkins')
      .select('date, trained, weight_kg, water_ml')
      .eq('patient_id', patient.id)
      .gte('date', weekAgoISO)
      .order('date', { ascending: false }),

    supabase
      .from('body_compositions')
      .select('body_fat_pct, muscle_mass_kg, recorded_at')
      .eq('patient_id', patient.id)
      .order('recorded_at', { ascending: false })
      .limit(1)
      .maybeSingle(),

    supabase
      .from('starter_plan_activations')
      .select('status,valid_until')
      .eq('patient_id', patient.id)
      .maybeSingle(),
  ])

  const planCandidates = planResult.data ?? []
  const plan =
    planCandidates.find((candidate) => candidate.source === 'specialist')
    ?? planCandidates.find((candidate) => candidate.source === 'ai' || candidate.source === 'template_cached')
    ?? planCandidates[0]
    ?? null
  const nutritionSource = (plan?.source === 'template_cached' ? 'ai' : plan?.source ?? 'specialist') as 'ai' | 'specialist'
  const starterExpired = tier === 'free'
    && starterResult.data?.status === 'ready'
    && starterResult.data.valid_until < today
  const workoutPlans = (starterExpired ? [] : workoutsResult.data ?? []).map((p) => ({
    ...p,
    day_of_week: p.day_of_week ?? null,
    created_at: p.created_at ?? new Date().toISOString(),
    workout_plan_exercises: (p.workout_plan_exercises ?? []).sort(
      (a, b) => a.sort_order - b.sort_order
    ),
  }))
  const completions = (completionsResult.data ?? []).map((c) => ({
    ...c,
    title: c.title ?? 'Treino',
    completed_at: c.completed_at ?? new Date().toISOString(),
    logs_json: c.logs_json ?? null,
  }))
  const checkins = checkinsResult.data ?? []
  const body = bodyCompResult.data

  const checkinsThisWeek = checkins.length
  const trainedThisWeek = checkins.filter((c) => c.trained === true).length
  const completionsThisWeek = completions.filter((c) => {
    const when = new Date(c.completed_at)
    return when >= weekAgo
  }).length
  const currentWeight = checkins.find((c) => c.weight_kg != null)?.weight_kg ?? null
  const todayWaterMl = checkins.find((c) => c.date === today)?.water_ml ?? 0

  const dayTargets = (plan?.day_targets_json ?? null) as Record<DayType, DayTargets> | null
  const alerts = (plan?.alerts_json ?? null) as AlertItem[] | null
  const shoppingList = (plan?.shopping_list_json ?? null) as ShoppingCategory[] | null

  const { mealIds, workoutPlanIds } = await getTodayCompletions(supabase, patient.id)

  // ── Rail data ───────────────────────────────────────────
  // Next meal: next nutrition_plan_meals with time >= now
  let railNextMeal: {
    meal_type: string
    time: string | null
    foods_summary: string | null
    macros: { p: number; c: number; g: number; kcal: number } | null
  } | null = null
  if (plan && plan.nutrition_plan_meals) {
    const now = new Date()
    const nowMinutes = now.getHours() * 60 + now.getMinutes()
    const meals = (plan.nutrition_plan_meals ?? []).slice().sort((a, b) => {
      const ta = a.time ? parseInt(a.time.replace(':', '')) : 9999
      const tb = b.time ? parseInt(b.time.replace(':', '')) : 9999
      return ta - tb
    })
    const next = meals.find((m) => {
      if (!m.time) return false
      const [h, mm] = m.time.split(':').map(Number)
      return h * 60 + mm >= nowMinutes
    }) ?? meals[0]
    if (next) {
      const foods = Array.isArray(next.foods_json)
        ? (next.foods_json as Array<{ name?: string; protein_g?: number; carbs_g?: number; fat_g?: number; calories?: number }>)
        : []
      const summary = foods.length > 0 ? foods.map((f) => f.name).filter(Boolean).join(', ') : null
      const macros = foods.length > 0
        ? foods.reduce(
            (acc, f) => ({
              p: acc.p + (f.protein_g ?? 0),
              c: acc.c + (f.carbs_g ?? 0),
              g: acc.g + (f.fat_g ?? 0),
              kcal: acc.kcal + (f.calories ?? 0),
            }),
            { p: 0, c: 0, g: 0, kcal: 0 },
          )
        : null
      railNextMeal = {
        meal_type: next.meal_type,
        time: next.time,
        foods_summary: summary,
        macros,
      }
    }
  }

  // Next workout: workout_plans matching today's day_of_week
  const todayDow = DAY_OF_WEEK_KEYS[new Date(`${today}T12:00:00`).getDay()]
  const nextWorkoutPlan = workoutPlans.find((w) => w.day_of_week === todayDow) ?? null
  const railNextWorkout = nextWorkoutPlan ? { title: nextWorkoutPlan.title } : null

  // Streak: count consecutive recent days with checkin
  let railStreak = 0
  {
    const { data: streakRows } = await supabase
      .from('daily_checkins')
      .select('date')
      .eq('patient_id', patient.id)
      .order('date', { ascending: false })
      .limit(60)
    if (streakRows && streakRows.length > 0) {
      let cursor = today
      for (const c of streakRows) {
        if (c.date === cursor) {
          railStreak++
          cursor = shiftAppDay(cursor, -1)
        } else if (railStreak > 0) {
          break
        }
      }
    }
  }
  const railTier = getTierForLevel(patient.level ?? 1)

  // Master review countdown: days until next month's quota refresh
  let daysUntilNextReview: number | null = null
  if (tier === 'master' && patient.master_consultations_quota_month) {
    const quotaMonth = patient.master_consultations_quota_month
    const [y, m] = quotaMonth.split('-').map(Number)
    const nextMonth = new Date(y, m, 1)
    const todayMs = new Date().getTime()
    daysUntilNextReview = Math.ceil((nextMonth.getTime() - todayMs) / 86400000)
  }

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-5 lg:max-w-[1600px] lg:mx-auto px-5 lg:px-6 pb-20">
      <div data-design="2.0" className="max-w-3xl mx-auto lg:mx-0 lg:max-w-none w-full pt-6 space-y-5 min-w-0">
      {specialistCtx && (
        <div className="flex items-center justify-between gap-3">
          <SpecialistAttribution context={specialistCtx} />
          <Link
            href="/meu-plano/historico"
            className="text-[11px] text-text-faint hover:text-text-muted underline whitespace-nowrap"
          >
            Ver histórico de revisões
          </Link>
        </div>
      )}
      {starterExpired && <StarterProgramExpired />}
      {activeTab === 'resumo' && (
        <PlanHero
          name={formatDisplayName(profile.name, '')}
          goal={patient.goal}
          planTitle={plan?.title ?? null}
          birthDate={patient.birth_date}
          weightKg={currentWeight}
          bodyFatPct={body?.body_fat_pct ?? null}
          muscleMassKg={body?.muscle_mass_kg ?? null}
          dayTargets={dayTargets}
        />
      )}

      <PlanTabs
        activeTab={activeTab}
        adherence={{
          checkinsThisWeek,
          trainedThisWeek,
          completionsThisWeek,
          totalCheckinsGoal: 7,
        }}
        nutritionPlan={plan}
        dayTargets={dayTargets}
        alerts={alerts}
        shoppingList={shoppingList}
        workoutPlans={workoutPlans}
        completions={completions}
        patientId={patient.id}
        initialWaterMl={todayWaterMl}
        completedMealIds={Array.from(mealIds)}
        completedPlanIdsToday={Array.from(workoutPlanIds)}
        tier={tier}
        nutritionSource={nutritionSource}
      />
      </div>
      <DesktopRail>
        {activeTab === 'dieta' ? (
          <>
            <HydrationRingCard currentMl={todayWaterMl} goalMl={3000} />
            <SubstitutionRailCard />
            <PhotoMealButton />
          </>
        ) : activeTab === 'resumo' ? (
          <>
            <NextMealCard meal={railNextMeal} />
            <NextWorkoutCard workout={railNextWorkout} />
            <StreakRingCard streak={railStreak} tier={railTier} />
            {daysUntilNextReview !== null && (
              <MasterReviewCard daysUntilNextReview={daysUntilNextReview} />
            )}
          </>
        ) : activeTab === 'treino' ? (
          <>
            <WorkoutVolumeCard completions={completions} />
            <PersonalRecordsCard workoutPlans={workoutPlans} completions={completions} />
            <StreakRingCard streak={railStreak} tier={railTier} />
            {daysUntilNextReview !== null && (
              <MasterReviewCard daysUntilNextReview={daysUntilNextReview} />
            )}
          </>
        ) : (
          <>
            <NextMealCard meal={railNextMeal} />
            <NextWorkoutCard workout={railNextWorkout} />
            <StreakRingCard streak={railStreak} tier={railTier} />
            {daysUntilNextReview !== null && (
              <MasterReviewCard daysUntilNextReview={daysUntilNextReview} />
            )}
          </>
        )}
      </DesktopRail>
    </div>
  )
}
