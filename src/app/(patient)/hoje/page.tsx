import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/server'
import { getTodayQuest, maybeCompleteQuest } from '@/lib/quests'
import { QuestPanel } from './_components/quest/quest-panel'
import { redirect } from 'next/navigation'
import { CheckinForm } from '@/components/patient/checkin-form'
import { StreakCard } from '@/components/patient/menu/streak-card'
import { DailyProgressCard } from '@/components/patient/menu/daily-progress-card'
import { HydrationTracker } from '@/components/patient/menu/hydration-tracker'
import { ChallengesSection } from '@/components/patient/menu/challenges-section'
import { QuickShortcuts } from '@/components/patient/menu/quick-shortcuts'
import { RecentActivityList } from '@/components/patient/menu/recent-activity'
import { HighlightedAchievements } from '@/components/patient/menu/highlighted-achievements'
import { WeightProgressCard } from '@/components/patient/menu/weight-progress-card'
import { NextAppointmentCard } from '@/components/patient/menu/next-appointment-card'
import { BodyCompositionCard } from '@/components/patient/menu/body-composition-card'
import { Body360Card, type BodySession } from '@/components/patient/hoje/body-360-card'
import { getRecentActivity } from '@/lib/menu/recent-activity'
import { getUserChallenges } from '@/lib/challenges/queries'
import { computeDailyProgress } from '@/lib/menu/progress'
import { getTodayCompletions } from '@/lib/completions/queries'
import { getAllAchievements } from '@/lib/achievements/actions'
import { getTodayAdditions } from '@/lib/catalog/additions'
import { CatalogAdditionList } from '@/components/catalog/CatalogAdditionBadge'
import { FoodLogCta } from '@/components/patient/hoje/food-log-cta'
import { MealsTrackerCard } from '@/components/patient/hoje/meals-tracker-card'
import { RegenReminderBanner } from '@/components/patient/menu/regen-reminder-banner'
import { MilestoneNudgeCard } from './_components/milestone-nudge-card'
import { ContextualTutorialHint } from '@/components/academy/contextual-tutorial-hint'
import { WelcomeCard } from './_components/welcome-card'
import { isFeatureEnabled } from '@/lib/feature-flags'
import { getMilestoneProgressForPatient, type MilestoneProgress } from '@/lib/tokens/progress'
import {
  getWeightInsight,
  getNextAppointment,
  getLatestBodyComposition,
} from '@/lib/menu/insights'
import { getSpecialistContext } from '@/lib/specialist/data'
import { SpecialistPanel } from '@/components/patient/specialist'
import { CockpitCanvas } from './_components/cockpit/cockpit-canvas'
import { CockpitGrid } from './_components/cockpit/cockpit-grid'
import { EditModeProvider } from './_components/edit-mode/edit-mode-provider'
import { EditToggleButton } from './_components/edit-mode/edit-toggle-button'
import { EditModeControls } from './_components/edit-mode/edit-mode-controls'
import { EditModeOverlay } from './_components/edit-mode/edit-mode-overlay'
import { SaveToast } from './_components/edit-mode/save-toast'
import { TodaySpecimen } from './_components/specimen/today-specimen'
import { WelcomePanel } from './_components/panels/welcome-panel'
import { StreakPanel } from './_components/panels/streak-panel'
import { NextAppointmentPanel } from './_components/panels/next-appointment-panel'
import { ApexBriefingPanel } from './_components/panels/apex-briefing-panel'
import { ConditionalPanels } from './_components/panels/conditional-panels'
import { HydrationQuickPanel } from './_components/panels/hydration-quick-panel'
import { AdherenceQuickPanel } from './_components/panels/adherence-quick-panel'
import { MiniWeekStripPanel } from './_components/panels/mini-week-strip-panel'
import { WearableCTAPanel } from './_components/panels/wearable-cta-panel'
import { getSpecimenContext } from '@/lib/cockpit/specimen-mapping'
import { detectCelebrations } from '@/lib/cockpit/celebration-triggers'
import { CelebrationOverlay } from './_components/cockpit/celebration-overlay'
import { CockpitIntroAck } from './_components/cockpit/cockpit-intro-ack'
import { getOrGenerateInsights, resolveSectorsPending } from '@/lib/apex/insights'
import { getVitalsForToday } from '@/lib/wearables/data'
import { VitalsPanel } from '@/components/patient/wearables/vitals-panel'
import { computeEligibility } from '@/lib/streak-protection'
import type { DashboardLayout } from '@/lib/cockpit/edit-mode/types'
import { RenewalBanner } from '@/components/patient/plano/renewal-banner'
import { computeWorkoutOfDay, type RawPlan, type RawCompletion } from '@/lib/hoje/compute-workout-of-day'
import { computeCheckinState, type RawCheckin } from '@/lib/hoje/compute-checkin-state'
import { HojeHero } from './_components/hoje-hero'
import { LazyZone } from './_components/lazy-zone'
import { FounderPioneerBanner } from '@/components/catalog/founder-pioneer-banner'
import { getFounderPioneerStatus } from '@/lib/catalog/pioneer'
import { firstName, timeGreeting } from '@/lib/apex/greeting'
import { appDay, appDayFromOffset, shiftAppDay } from '@/lib/date/app-day'
import { formatDisplayName } from '@/lib/display/name'

function calcStreak(dates: string[]): number {
  if (!dates.length) return 0
  const sorted = [...dates].sort().reverse()
  let streak = 0
  let expected = appDayFromOffset(-1)
  for (const date of sorted) {
    if (date === expected) {
      streak++
      expected = shiftAppDay(expected, -1)
    } else {
      break
    }
  }
  return streak
}

function calcBestStreak(dates: string[]): number {
  if (!dates.length) return 0
  const set = new Set(dates)
  let best = 0
  for (const d of dates) {
    let run = 1
    let key = d
    while (true) {
      key = shiftAppDay(key, -1)
      if (set.has(key)) run++
      else break
    }
    if (run > best) best = run
  }
  return best
}

export default async function MenuPage({
  searchParams,
}: {
  searchParams: Promise<{ meal_logged?: string; welcome?: string }>
}) {
  const sp = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, name')
    .eq('user_id', user!.id)
    .single()

  const { data: patient } = await supabase
    .from('patients')
    .select('id, goal, target_weight_kg, target_date, subscription_tier, subscription_expires_at, last_nutrition_regen_at, last_workout_regen_at, tokens_balance, streak_saves_used_count, streak_saves_quota_month, dashboard_layout, pending_change_doctor_id')
    .eq('profile_id', profile?.id ?? '')
    .maybeSingle()

  // Gate de onboarding fica no proxy (src/proxy.ts). Se chegou aqui sem patient,
  // significa que algo inesperado aconteceu — manda pro onboarding como safety net.
  if (!patient) redirect('/onboarding')

  const savedLayout = (patient.dashboard_layout ?? null) as DashboardLayout | null
  const pioneerStatus = await getFounderPioneerStatus(supabase, profile?.id ?? null)

  const today = appDay()

  const [checkinResult, checkinsResult, mealsTotalResult, plansTotalResult, todayCompletions, foodLogsTodayResult] = await Promise.all([
    supabase
      .from('daily_checkins')
      .select('weight_kg, sleep_hours, mood, trained, water_ml, data_origin')
      .eq('patient_id', patient.id)
      .eq('date', today)
      .maybeSingle(),
    supabase
      .from('daily_checkins')
      .select('date')
      .eq('patient_id', patient.id)
      .order('date', { ascending: false })
      .limit(365),
    supabase
      .from('nutrition_plans')
      .select('id, nutrition_plan_meals(id, meal_type, time, sort_order)')
      .eq('patient_id', patient.id)
      .lte('valid_from', today)
      .or(`valid_until.is.null,valid_until.gte.${today}`)
      .order('valid_from', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('workout_plans')
      .select('id', { count: 'exact', head: true })
      .eq('patient_id', patient.id),
    getTodayCompletions(supabase, patient.id),
    supabase
      .from('food_logs')
      .select('total_kcal')
      .eq('patient_id', patient.id)
      .eq('date', today),
  ])

  const foodLogsToday = foodLogsTodayResult.data ?? []
  const foodLogsKcal = foodLogsToday.reduce((acc, l) => acc + (l.total_kcal ?? 0), 0)

  const todayCheckin = checkinResult.data
  const dates = (checkinsResult.data ?? []).map((c) => c.date)
  const streak = calcStreak(dates)
  const bestStreak = calcBestStreak(dates)

  const celebrationTriggers = detectCelebrations({
    currentStreakDays: streak,
    bestStreakDays: bestStreak,
    todayCheckinDone: !!todayCheckin,
    todayDayOfWeek: new Date().getDay(),
    todayDate: today,
    recentCheckinDates: dates.slice(0, 7),
  })

  // Streak Save eligibility (Plano 5D-2)
  const tokensBalance = patient.tokens_balance ?? 0
  const usedThisMonth = patient.streak_saves_quota_month === today.slice(0, 7)
    ? (patient.streak_saves_used_count ?? 0)
    : 0
  const lastCheckin = dates.length > 0 ? dates[0] : null
  const nowHour = new Date().getHours()
  const saveEligibility = computeEligibility({
    streakDays: streak,
    lastCheckinDate: lastCheckin,
    todayDate: today,
    hourOfDay: nowHour,
    savesUsedThisMonth: usedThisMonth,
    tokensBalance,
  })

  const recent = await getRecentActivity(supabase, patient.id)

  const planMealsRaw = (mealsTotalResult.data?.nutrition_plan_meals ?? []) as Array<{
    id: string
    meal_type: string
    time: string | null
    sort_order: number
  }>
  const planMeals = [...planMealsRaw].sort((a, b) => a.sort_order - b.sort_order)
  const mealsTotal = planMeals.length
  const mealsDone = todayCompletions.mealIds.size
  const completedMealIds = todayCompletions.mealIds
  const workoutsTotal = plansTotalResult.count ?? 0
  const workoutsDone = todayCompletions.workoutPlanIds.size + todayCompletions.avulsoCount
  const trainedToday = workoutsDone > 0 || todayCheckin?.trained === true

  const waterMl = todayCheckin?.water_ml ?? 0
  const waterGoalMl = 3000

  const progress = computeDailyProgress({
    hasCheckin: !!todayCheckin,
    trained: trainedToday,
    workoutsDone,
    workoutsTotal,
    mealsDone,
    mealsTotal: mealsTotal || 5,
    waterMl,
    waterGoalMl,
  })

  const achievementsData = await getAllAchievements({
    profileId: profile?.id ?? '',
    patientId: patient.id,
  })

  const catalogEnabled = await isFeatureEnabled(supabase, 'catalog_enabled', profile?.id ?? null)
  const tokensEnabled = await isFeatureEnabled(supabase, 'tokens_engagement_enabled', profile?.id ?? null)
  const [additions, weightInsight, nextAppointment, bodyComposition, challenges] = await Promise.all([
    catalogEnabled ? getTodayAdditions(supabase, patient.id) : Promise.resolve([]),
    getWeightInsight(supabase, patient.id, patient.target_weight_kg ?? null, patient.target_date ?? null),
    getNextAppointment(supabase, patient.id),
    getLatestBodyComposition(supabase, patient.id),
    getUserChallenges(supabase, patient.id),
  ])

  const specialistCtx = patient.subscription_tier === 'master'
    ? await getSpecialistContext(supabase, patient.id)
    : null

  // Body 360° — carrega últimas 2 sessões (agrupadas por taken_at) com signed URLs.
  // Limit 12 fotos cobre 2 sessões com até 6 ângulos cada (futuro-proof).
  const { data: bodyPhotosRaw } = await supabase
    .from('progress_photos')
    .select('image_url, angle, taken_at, weight_kg')
    .eq('patient_id', patient.id)
    .order('taken_at', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(12)

  const bodySessionsMap = new Map<string, { weight_kg: number | null; rows: typeof bodyPhotosRaw }>()
  for (const p of bodyPhotosRaw ?? []) {
    const existing = bodySessionsMap.get(p.taken_at)
    if (existing) {
      existing.rows!.push(p)
      if (existing.weight_kg == null && p.weight_kg != null) existing.weight_kg = p.weight_kg
    } else {
      bodySessionsMap.set(p.taken_at, { weight_kg: p.weight_kg, rows: [p] })
    }
  }
  const sortedSessionDates = Array.from(bodySessionsMap.keys()).sort((a, b) => b.localeCompare(a))
  async function buildSession(date: string): Promise<BodySession | null> {
    const session = bodySessionsMap.get(date)
    if (!session || !session.rows) return null
    const photos = await Promise.all(
      session.rows.map(async (row) => {
        let signed_url: string | null = null
        if (row.image_url) {
          const { data: signed } = await supabase.storage
            .from('body-photos')
            .createSignedUrl(row.image_url, 60 * 60)
          signed_url = signed?.signedUrl ?? null
        }
        return { angle: row.angle, signed_url, taken_at: row.taken_at }
      }),
    )
    return { taken_at: date, photos, weight_kg: session.weight_kg }
  }
  const latestBodySession = sortedSessionDates[0] ? await buildSession(sortedSessionDates[0]) : null
  const previousBodySession = sortedSessionDates[1] ? await buildSession(sortedSessionDates[1]) : null

  // Cockpit foundation — specimen context + intro flag
  const specimenContext = await getSpecimenContext(supabase, {
    patientId: patient.id,
    today,
    waterGoalMl,
  })

  const { data: introProfile } = await supabase
    .from('profiles')
    .select('cockpit_intro_seen')
    .eq('user_id', user!.id)
    .maybeSingle()
  const introFirstTime = !introProfile?.cockpit_intro_seen

  // Apex IA daily insights (Plano 5A)
  const sectorsPending = resolveSectorsPending(specimenContext.sectors)
  const insights = await getOrGenerateInsights(supabase, patient.id, {
    patientName: formatDisplayName(profile?.name, 'Paciente'),
    today,
    hour: new Date().getHours(),
    goal: patient.goal ?? null,
    weight: {
      currentKg: specimenContext.centerInputs.weightKg,
      targetKg: patient.target_weight_kg ?? null,
      deltaWeekKg: weightInsight?.deltaWeek ?? null,
      deltaPlanStartKg: null,
    },
    adherence: {
      pct: specimenContext.adherencePct,
      sectorsDone:
        Math.round(specimenContext.sectors.checkin) +
        Math.round(specimenContext.sectors.water) +
        Math.round(specimenContext.sectors.training) +
        Math.round(specimenContext.sectors.meal),
      sectorsPending,
    },
    streak: {
      currentDays: streak,
      bestDays: bestStreak,
      isRecordToday: streak > 0 && streak === bestStreak,
    },
  })
  const primaryGreeting = `${timeGreeting(new Date())}, ${firstName(profile?.name) || 'Atleta'}`

  // Wearables vitals (Plano 5C — display-only)
  const vitals = await getVitalsForToday(supabase, patient.id, today)

  // Daily Quest (Plano 5D-1)
  const questCtx = await getTodayQuest(supabase, patient.id, today)

  if (questCtx && questCtx.raw.status === 'pending') {
    const sectorsDone =
      Math.round(specimenContext.sectors.checkin) +
      Math.round(specimenContext.sectors.water) +
      Math.round(specimenContext.sectors.training) +
      Math.round(specimenContext.sectors.meal)

    const adminClient = createAdminClient()
    const { completed } = await maybeCompleteQuest(
      adminClient,
      questCtx.raw.id,
      questCtx.predicate,
      {
        waterMl: specimenContext.centerInputs.waterMl,
        sectorsDone,
        mealsDone: foodLogsToday.length,
        workoutDoneToday: workoutsDone > 0,
        checkinDoneToday: !!todayCheckin,
      },
      questCtx.raw.reward_tokens,
      patient.id,
    )
    if (completed) {
      questCtx.ui.status = 'completed'
      questCtx.ui.completedAt = new Date().toISOString()
    }
  }

  // Build week strip days a partir dos checkins recentes (últimos 7 dias incluindo hoje)
  const last7 = Array.from({ length: 7 }, (_, idx) => appDayFromOffset(idx - 6))
  const checkinDateSet = new Set(dates)
  const weekStripDays = last7.map((date) => ({
    date,
    // Heurística: se houve check-in no dia, usar 100%; senão 0%.
    // Hoje usa o specimenContext.adherencePct (real-time).
    adherencePct: date === today
      ? specimenContext.adherencePct
      : checkinDateSet.has(date)
        ? 100
        : 0,
    isToday: date === today,
  }))
  const weightDeltaWeek = weightInsight?.deltaWeek ?? null

  // Busca primeiro appointment passado, status confirmed, sem review feita.
  // Grace period: só pede review 1h após o horário da consulta (paciente
  // teve tempo de fazer a consulta + 1h pra refletir antes de avaliar).
  let reviewPrompt: { appointmentId: string; doctorFirstName: string } | null = null
  const REVIEW_GRACE_MS = 60 * 60 * 1000 // 1 hora
  const { data: candidates } = await supabase
    .from('appointments')
    .select(`id, slot:available_slots(date, time, duration_min), doctor:doctors(profile:profiles!doctors_profile_id_fkey(name))`)
    .eq('patient_id', patient.id)
    .eq('status', 'confirmed')
    .order('created_at', { ascending: false })
    .limit(20)
  if (candidates) {
    const now = Date.now()
    type Cand = {
      id: string
      slot: { date: string; time: string; duration_min?: number | null } | { date: string; time: string; duration_min?: number | null }[] | null
      doctor: { profile: { name: string } | { name: string }[] | null } | { profile: { name: string } | { name: string }[] | null }[] | null
    }
    for (const c of candidates as Cand[]) {
      const slot = Array.isArray(c.slot) ? c.slot[0] : c.slot
      if (!slot) continue
      const slotEndMs = new Date(`${slot.date}T${slot.time}`).getTime()
        + (slot.duration_min ?? 60) * 60 * 1000
      // Só mostra review se já passou grace period após o FIM da consulta
      if (slotEndMs + REVIEW_GRACE_MS > now) continue
      const { data: existing } = await supabase
        .from('doctor_reviews').select('id').eq('appointment_id', c.id).maybeSingle()
      if (existing) continue
      const docWrap = Array.isArray(c.doctor) ? c.doctor[0] : c.doctor
      const docProfile = docWrap?.profile && (Array.isArray(docWrap.profile) ? docWrap.profile[0] : docWrap.profile)
      const name = docProfile?.name ?? 'Profissional'
      reviewPrompt = { appointmentId: c.id, doctorFirstName: name.split(' ')[0] }
      break
    }
  }

  // Milestone nudge — best-effort. Falha silenciosa se a query der erro,
  // mantendo /hoje rendering sem afetar o resto da página.
  let milestoneProgresses: MilestoneProgress[] = []
  if (tokensEnabled) {
    try {
      milestoneProgresses = await getMilestoneProgressForPatient(supabase, patient.id)
    } catch {
      milestoneProgresses = []
    }
  }

  // Welcome card pós-claim: carrega nome do nutri assigned se ?welcome=1
  let welcomeDoctorName = ''
  if (sp.welcome === '1') {
    const { data: pt } = await supabase
      .from('patients')
      .select('assigned_doctor_id, doctors:assigned_doctor_id(profiles:profile_id(name))')
      .eq('id', patient.id)
      .maybeSingle()
    const dr = pt?.doctors
      ? Array.isArray(pt.doctors) ? pt.doctors[0] : pt.doctors
      : null
    const drProf = dr?.profiles
      ? Array.isArray(dr.profiles) ? dr.profiles[0] : dr.profiles
      : null
    welcomeDoctorName = drProf?.name ?? 'seu nutri'
  }

  // ===== MOBILE HERO — Task 8 mobile-first overhaul =====
  const todayDate = new Date()
  const todayIso = today
  const DAY_KEYS_PT = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'] as const
  const DAY_LABELS_FULL_PT = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'] as const
  const MONTH_SHORT_PT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  const todayLabel = DAY_KEYS_PT[todayDate.getDay()].toUpperCase()
  const todayHuman = `${DAY_LABELS_FULL_PT[todayDate.getDay()]}, ${todayDate.getDate()} ${MONTH_SHORT_PT[todayDate.getMonth()]}`

  const { data: plansRaw } = await supabase
    .from('workout_plans')
    .select(`
      id, title, description, day_of_week, created_at,
      workout_plan_exercises (
        library_id, sets, rest_seconds, sort_order
      )
    `)
    .eq('patient_id', patient.id)
    .order('created_at', { ascending: false })

  const allLibraryIds = (plansRaw ?? [])
    .map((p) => {
      const sorted = (p.workout_plan_exercises ?? []).slice().sort(
        (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0),
      )
      return sorted[0]?.library_id ?? null
    })
    .filter((id): id is string => !!id)

  const libraryMap = new Map<string, {
    id: string
    model_url: string | null
    animation_clip: string | null
    animation_status: string | null
    camera_preset: string | null
    playback_speed: number | null
    preview_url: string | null
    thumbnail_url: string | null
    image_start_url: string | null
    image_end_url: string | null
    media_source: string | null
    media_review_status: string | null
  }>()
  if (allLibraryIds.length > 0) {
    const { data: libRows } = await supabase
      .from('exercise_library')
      .select('id, model_url, animation_clip, animation_status, camera_preset, playback_speed, preview_url, thumbnail_url, image_start_url, image_end_url, media_source, media_review_status')
      .in('id', allLibraryIds)
    for (const r of libRows ?? []) libraryMap.set(r.id, r)
  }

  const { data: completionsRaw } = await supabase
    .from('workout_completions')
    .select('id, plan_id, completed_at, duration_min, logs_json')
    .eq('patient_id', patient.id)
    .gte('completed_at', `${todayIso}T00:00:00.000Z`)
    .lte('completed_at', `${todayIso}T23:59:59.999Z`)

  const { data: checkinRaw } = await supabase
    .from('daily_checkins')
    .select('mood, weight_kg')
    .eq('patient_id', patient.id)
    .eq('date', todayIso)
    .maybeSingle()

  const plansForCompute: RawPlan[] = (plansRaw ?? []).map((p) => {
    const exercises = (p.workout_plan_exercises ?? []).slice().sort(
      (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0),
    )
    const first = exercises[0] ?? null
    const firstLib = first?.library_id ? libraryMap.get(first.library_id) ?? null : null
    return {
      id: p.id,
      title: p.title ?? 'Treino',
      description: p.description,
      day_of_week: p.day_of_week,
      created_at: p.created_at ?? new Date(0).toISOString(),
      exercises: exercises.map((e) => ({
        library_id: e.library_id,
        default_sets: e.sets,
        default_rest_seconds: e.rest_seconds,
      })),
      firstExerciseLibrary: firstLib,
    }
  })

  const completionsForCompute: RawCompletion[] = (completionsRaw ?? []).map((c) => ({
    id: c.id,
    plan_id: c.plan_id ?? '',
    completed_at: c.completed_at ?? new Date(0).toISOString(),
    duration_min: c.duration_min,
    logs_json: (c.logs_json as Record<string, Array<{ setNumber: number; weightKg: number | null; reps: number | null; loggedAt: string }>>) ?? null,
  }))

  const workoutHeroState = computeWorkoutOfDay({
    plans: plansForCompute,
    completions: completionsForCompute,
    today: todayDate,
  })

  const checkinForCompute: RawCheckin | null = checkinRaw
    ? { mood: checkinRaw.mood as RawCheckin['mood'], weight_kg: checkinRaw.weight_kg }
    : null

  const checkinState = computeCheckinState(checkinForCompute)

  return (
    <>
      {/* ===== MOBILE: novo layout 4-zonas (Task 8 mobile-first overhaul) ===== */}
      <div className="md:hidden min-h-screen max-w-md mx-auto space-y-6 overflow-hidden bg-[radial-gradient(circle_at_82%_0%,rgba(212,245,106,0.22),transparent_34%),radial-gradient(circle_at_8%_10%,rgba(168,85,247,0.22),transparent_30%),linear-gradient(180deg,#07080b_0%,#050607_58%,#030303_100%)] px-4 pt-[calc(env(safe-area-inset-top)+1rem)] pb-28">
        <HojeHero
          patientName={formatDisplayName(profile?.name, 'Atleta')}
          todayLabel={todayLabel}
          todayHuman={todayHuman}
          todayIso={todayIso}
          patientId={patient.id}
          workout={workoutHeroState}
          checkin={checkinState}
        />

        <FounderPioneerBanner status={pioneerStatus} compact />

        {/* ZONA 2: HÁBITOS DO DIA (sem lazy) */}
        <section className="space-y-4" aria-labelledby="zona-habitos-title">
          <h2 id="zona-habitos-title" className="text-[10px] uppercase tracking-wider text-text-faint">
            Hábitos do dia
          </h2>
          {planMeals.length > 0 ? (
            <MealsTrackerCard
              planMeals={planMeals}
              completedIds={completedMealIds}
              todayKcal={foodLogsKcal}
              todayCount={foodLogsToday.length}
            />
          ) : (
            <FoodLogCta todayKcal={foodLogsKcal} todayCount={foodLogsToday.length} />
          )}
          <HydrationTracker
            patientId={patient.id}
            date={today}
            initialMl={waterMl}
            goalMl={waterGoalMl}
          />
          <DailyProgressCard progress={progress} />
        </section>

        {/* ZONA 3: PROGRESSO (lazy) */}
        <LazyZone minHeight={400}>
          <section className="space-y-4" aria-labelledby="zona-progresso-title">
            <h2 id="zona-progresso-title" className="text-[10px] uppercase tracking-wider text-text-faint">
              Progresso
            </h2>
            <StreakCard currentDays={streak} bestDays={bestStreak} />
            <HighlightedAchievements unlocked={achievementsData.unlocked} />
            {weightInsight && <WeightProgressCard data={weightInsight} insight={insights.weight} />}
            <BodyCompositionCard data={bodyComposition} />
            <Body360Card latest={latestBodySession} previous={previousBodySession} />
          </section>
        </LazyZone>

        {/* ZONA 4: OPERACIONAL (lazy) */}
        <LazyZone minHeight={400}>
          <section className="space-y-4" aria-labelledby="zona-operacional-title">
            <h2 id="zona-operacional-title" className="text-[10px] uppercase tracking-wider text-text-faint">
              Agenda & atividade
            </h2>
            <NextAppointmentCard data={nextAppointment} />
            <RecentActivityList items={recent} />
            <ChallengesSection items={challenges} />
            {questCtx && <QuestPanel quest={questCtx.ui} />}
            <MilestoneNudgeCard progresses={milestoneProgresses} />
            <RegenReminderBanner
              tier={(patient.subscription_tier ?? 'free') as 'free' | 'pro' | 'master'}
              lastNutritionRegenAt={patient.last_nutrition_regen_at ?? null}
              lastWorkoutRegenAt={patient.last_workout_regen_at ?? null}
              apexHref="/suporte"
            />
            <CatalogAdditionList items={additions} />
          </section>
        </LazyZone>
      </div>

      {/* ===== DESKTOP: preserva 100% do layout legado ===== */}
      <div className="hidden md:block">
      <div className="mx-auto max-w-[1600px] px-6 pt-4">
        <FounderPioneerBanner status={pioneerStatus} compact />
      </div>

      {/* COCKPIT — visível só em lg+ */}
      <EditModeProvider initialLayout={savedLayout}>
        <CockpitCanvas streakDays={streak}>
          <EditToggleButton />
          <EditModeControls />
          <CockpitGrid
            slots={{
              specimen: <TodaySpecimen context={specimenContext} />,
              welcome: <WelcomePanel name={formatDisplayName(profile?.name, '')} goal={patient.goal ?? null} greeting={primaryGreeting} />,
              streak: <StreakPanel currentDays={streak} bestDays={bestStreak} insight={insights.streak} saveEligibility={saveEligibility} />,
              hydration_quick: <HydrationQuickPanel waterMl={specimenContext.centerInputs.waterMl} goalMl={specimenContext.centerInputs.waterGoalMl} />,
              next_appointment: <NextAppointmentPanel data={nextAppointment} />,
              apex_briefing: <ApexBriefingPanel />,
              adherence_quick: <AdherenceQuickPanel
                adherencePct={specimenContext.adherencePct}
                sectorsDone={
                  Math.round(specimenContext.sectors.checkin) +
                  Math.round(specimenContext.sectors.water) +
                  Math.round(specimenContext.sectors.training) +
                  Math.round(specimenContext.sectors.meal)
                }
                sectorsPending={sectorsPending}
                insight={insights.adherence}
              />,
              specialist: patient.subscription_tier === 'master' && specialistCtx
                ? <SpecialistPanel context={specialistCtx} variant="hero" />
                : <MiniWeekStripPanel days={weekStripDays} weightDeltaWeek={weightDeltaWeek} />,
              quest: questCtx ? <QuestPanel quest={questCtx.ui} /> : undefined,
              reminders: (
                <ConditionalPanels
                  tier={(patient.subscription_tier ?? 'free') as 'free' | 'pro' | 'master'}
                  lastNutritionRegenAt={patient.last_nutrition_regen_at ?? null}
                  lastWorkoutRegenAt={patient.last_workout_regen_at ?? null}
                  milestoneProgresses={milestoneProgresses}
                  reviewPrompt={reviewPrompt}
                />
              ),
              vitals: vitals ? <VitalsPanel context={vitals} /> : <WearableCTAPanel />,
            }}
          />
          <CelebrationOverlay triggers={celebrationTriggers} />
          {introFirstTime && <CockpitIntroAck />}
        </CockpitCanvas>
        <EditModeOverlay />
        <SaveToast />
      </EditModeProvider>

      {/* FEED LEGACY removido em 2026-05-28 (Backlog /hoje refinements).
          Era um <div className="md:hidden ..."> nested dentro do wrapper
          <div className="hidden md:block">, então estava unreachable em
          qualquer viewport. Mobile usa cockpit zone novo (lines 380-628)
          desde A1 Mobile-First Overhaul (2026-05-14). */}

      {/* COCKPIT INTERACTIVE ZONE — md+ — toda informação que o cockpit acima não cobre.
          Mostra: CheckinForm + Hydration interativo + FoodLogCta + Weight + BodyComp +
          Challenges + Recent activity + Achievements + QuickShortcuts.
          Esconde os cards que já são representados pelo cockpit (welcome/streak/next-appt/apex-briefing/specialist/reminders). */}
      <div data-design="2.0" className="hidden md:block max-w-[1600px] mx-auto px-6 pb-12">
        {sp.welcome === '1' && (
          <div className="mb-4">
            <WelcomeCard doctorName={welcomeDoctorName} initiallyOpen={true} />
          </div>
        )}
        {sp.meal_logged === '1' && (
          <div className="apex-card mb-4 flex items-center gap-2 px-4 py-3 text-sm text-text-primary">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-brand-primary flex-shrink-0">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            Refeição registrada com sucesso.
          </div>
        )}

        {patient.subscription_tier === 'master' && (
          <div className="mb-4">
            <RenewalBanner
              expiresAt={patient.subscription_expires_at}
              hasPendingChange={!!patient.pending_change_doctor_id}
            />
          </div>
        )}

        {/* Linha 1 — ações principais (col-span 7+5): CheckinForm e HydrationTracker side-by-side */}
        <div className="grid grid-cols-12 gap-4 mb-4">
          <div id="checkin" className="col-span-12 lg:col-span-7">
            <CheckinForm
              patientId={patient.id}
              date={today}
              streak={streak}
              initialData={
                todayCheckin
                  ? {
                      weight_kg: todayCheckin.weight_kg,
                      sleep_hours: todayCheckin.sleep_hours,
                      mood: todayCheckin.mood,
                      data_origin: todayCheckin.data_origin ?? null,
                    }
                  : null
              }
            />
          </div>
          <div id="hydration" className="col-span-12 lg:col-span-5">
            <HydrationTracker
              patientId={patient.id}
              date={today}
              initialMl={waterMl}
              goalMl={waterGoalMl}
            />
          </div>
        </div>

        {/* Linha 2 — Meals tracker (com plano) ou FoodLogCta (sem plano) + DailyProgress */}
        <div className="grid grid-cols-12 gap-4 mb-4">
          <div className="col-span-12 lg:col-span-7">
            {planMeals.length > 0 ? (
              <MealsTrackerCard
                planMeals={planMeals}
                completedIds={completedMealIds}
                todayKcal={foodLogsKcal}
                todayCount={foodLogsToday.length}
              />
            ) : (
              <FoodLogCta todayKcal={foodLogsKcal} todayCount={foodLogsToday.length} />
            )}
          </div>
          <div className="col-span-12 lg:col-span-5">
            <DailyProgressCard progress={progress} />
          </div>
        </div>

        {/* Linha 3 — Insights de progresso: Weight + BodyComp side-by-side */}
        <div className="grid grid-cols-12 gap-4 mb-4">
          {weightInsight && (
            <div className="col-span-12 lg:col-span-6">
              <WeightProgressCard data={weightInsight} insight={insights.weight} />
            </div>
          )}
          <div className={weightInsight ? 'col-span-12 lg:col-span-6' : 'col-span-12'}>
            <BodyCompositionCard data={bodyComposition} />
          </div>
        </div>

        {/* Linha 3.5 — Visão 360° (full width, sempre presente; tem empty state próprio) */}
        <div className="mb-4">
          <Body360Card latest={latestBodySession} previous={previousBodySession} />
        </div>

        {/* Catalog additions (condicional) */}
        {additions.length > 0 && (
          <div className="mb-4">
            <CatalogAdditionList items={additions} />
          </div>
        )}

        {/* Linha 4 — Challenges (full width — carousel) */}
        <div className="mb-4">
          <ChallengesSection items={challenges} />
        </div>

        {/* Linha 5 — Engajamento: Achievements + Recent Activity */}
        <div className="grid grid-cols-12 gap-4 lg:gap-6 mb-4">
          <div className="col-span-12 lg:col-span-7">
            <HighlightedAchievements unlocked={achievementsData.unlocked} />
          </div>
          <div className="col-span-12 lg:col-span-5">
            <RecentActivityList items={recent} />
          </div>
        </div>

        {/* Linha 6 — Atalhos rápidos */}
        <QuickShortcuts />
      </div>
      </div>
      <ContextualTutorialHint routeMatch="/hoje" />
    </>
  )
}
