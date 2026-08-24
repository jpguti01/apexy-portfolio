import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getSpecialistContext } from '@/lib/specialist/data'
import { SpecialistPanel, SpecialistEmptyState } from '@/components/patient/specialist'
import { ProfileHeader } from './_components/profile-header'
import { VoceTabs } from './_components/voce-tabs'
import {
  computeStreak,
  computeWeeklyChart,
  estimateCalories,
  startOfWeek,
  startOfMonth,
  nDaysAgo,
  ymd,
  parseYmd,
  type Tier,
} from './_lib/stats'
import { getTierForLevel } from '@/lib/achievements/tiers'

export const dynamic = 'force-dynamic'

export default async function VocePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, name, avatar_url, role, city, state, bio, is_public, public_badges')
    .eq('user_id', user.id)
    .single()
  if (!profile) redirect('/login')

  const { data: patient } = await supabase
    .from('patients')
    .select('id, goal, birth_date, xp, level, subscription_tier, subscription_started_at')
    .eq('profile_id', profile.id)
    .maybeSingle()
  if (!patient) redirect('/onboarding')

  const today = new Date()
  const weekStartStr = ymd(startOfWeek(today))
  const monthStartStr = ymd(startOfMonth(today))
  const twelveWeeksAgoStr = ymd(nDaysAgo(12 * 7, today))
  const sixtyDaysAgoStr = ymd(nDaysAgo(60, today))

  const [
    weekWorkouts,
    weekMeals,
    monthCheckins,
    last12wWorkouts,
    recentCheckinsAll,
    recentWorkouts,
    totalWorkoutsCount,
    followersRes,
    followingRes,
  ] = await Promise.all([
    supabase
      .from('workout_completions')
      .select('id, duration_min, title, completed_at, date')
      .eq('patient_id', patient.id)
      .gte('date', weekStartStr)
      .order('completed_at', { ascending: false }),
    supabase
      .from('meal_completions')
      .select('id, date')
      .eq('patient_id', patient.id)
      .gte('date', weekStartStr),
    supabase
      .from('daily_checkins')
      .select('id, date, trained, weight_kg, sleep_hours, mood, water_ml')
      .eq('patient_id', patient.id)
      .gte('date', monthStartStr)
      .order('date', { ascending: false }),
    supabase
      .from('workout_completions')
      .select('id, date, duration_min')
      .eq('patient_id', patient.id)
      .gte('date', twelveWeeksAgoStr)
      .order('date', { ascending: false }),
    supabase
      .from('daily_checkins')
      .select('id, date, trained, weight_kg, sleep_hours, mood, water_ml')
      .eq('patient_id', patient.id)
      .gte('date', sixtyDaysAgoStr)
      .order('date', { ascending: false })
      .limit(30),
    supabase
      .from('workout_completions')
      .select('id, title, duration_min, date, completed_at')
      .eq('patient_id', patient.id)
      .order('completed_at', { ascending: false })
      .limit(30),
    supabase
      .from('workout_completions')
      .select('id', { count: 'exact', head: true })
      .eq('patient_id', patient.id),
    supabase
      .from('follows')
      .select('follower_id', { count: 'exact', head: true })
      .eq('following_id', profile.id),
    supabase
      .from('follows')
      .select('following_id', { count: 'exact', head: true })
      .eq('follower_id', profile.id),
  ])

  const followersCount = followersRes.count ?? 0
  const followingCount = followingRes.count ?? 0

  const [trophyCatalogRes, unlockedRes] = await Promise.all([
    supabase
      .from('trophies')
      .select('id, threshold, label, color, display_order')
      .order('display_order', { ascending: true }),
    supabase
      .from('user_trophies')
      .select('trophy_id')
      .eq('patient_id', patient.id),
  ])

  const trophyCatalog = trophyCatalogRes.data ?? []
  const unlockedTrophyIds = (unlockedRes.data ?? []).map(r => r.trophy_id)

  const totalMinutes = (weekWorkouts.data ?? []).reduce(
    (acc, w) => acc + (w.duration_min ?? 0), 0
  )
  const workoutCount = weekWorkouts.data?.length ?? 0
  const mealsCount = weekMeals.data?.length ?? 0
  const calories = estimateCalories(totalMinutes)
  const weekCheckins = (monthCheckins.data ?? []).filter(c => c.date >= weekStartStr)
  const checkinsCount = weekCheckins.filter(hasCheckinSignal).length
  const waterMl = weekCheckins.reduce((sum, c) => sum + (c.water_ml ?? 0), 0)

  const workoutsForChart = (last12wWorkouts.data ?? [])
    .filter((w): w is { id: string; date: string; duration_min: number | null } =>
      w.date != null
    )
    .map(w => ({ date: w.date, duration_min: w.duration_min }))

  const recentWorkoutsList = (recentWorkouts.data ?? [])
    .filter(w => w.date != null && w.completed_at != null)
    .map(w => ({
      id: w.id,
      title: w.title ?? 'Treino',
      duration_min: w.duration_min,
      date: w.date as string,
      completed_at: w.completed_at as string,
    }))

  const checkinDates = (recentCheckinsAll.data ?? [])
    .filter(hasCheckinSignal)
    .map(c => c.date)
  const workoutDates = workoutsForChart.map(w => w.date)
  const allActivityDates = Array.from(new Set([...checkinDates, ...workoutDates]))
  const streak = computeStreak(allActivityDates)

  const monthDates = new Set<string>()
  for (const c of (monthCheckins.data ?? [])) {
    if (hasCheckinSignal(c)) {
      monthDates.add(c.date)
    }
  }
  for (const w of workoutsForChart) {
    if (w.date >= monthStartStr) monthDates.add(w.date)
  }

  const weeklyStreakWeeks = computeWeeklyStreak(allActivityDates)
  const cutoff = nDaysAgo(weeklyStreakWeeks * 7, today)
  const activitiesInStreak = workoutDates.filter(d => parseYmd(d) >= cutoff).length

  const chartData = computeWeeklyChart(workoutsForChart, 12)

  const tier = (patient.subscription_tier ?? 'free') as Tier
  const totalActivities = totalWorkoutsCount.count ?? 0

  const specialistCtx = tier === 'master'
    ? await getSpecialistContext(supabase, patient.id)
    : null

  return (
    <div data-design="2.0" className="pb-40">
      <ProfileHeader
        userId={user.id}
        name={profile.name ?? 'Atleta'}
        avatarUrl={profile.avatar_url ?? ''}
        city={profile.city ?? ''}
        state={profile.state ?? ''}
        bio={profile.bio ?? ''}
        tier={tier}
        subscriptionStartedAt={patient.subscription_started_at}
        level={patient.level ?? 1}
        followers={followersCount}
        following={followingCount}
        activities={totalActivities}
        weeklyStreak={weeklyStreakWeeks}
        isPublic={profile.is_public === true}
        achievementTier={getTierForLevel(patient.level ?? 1)}
        unlockedTrophiesCount={unlockedTrophyIds.length}
        totalTrophiesCount={trophyCatalog.length}
        dailyStreak={streak.current}
        publicBadges={Array.isArray(profile.public_badges) ? profile.public_badges.filter((badge): badge is string => typeof badge === 'string') : []}
      />

      {tier === 'master' && (
        <div className="px-4 mt-4 mb-2 max-w-2xl mx-auto">
          {specialistCtx
            ? <SpecialistPanel context={specialistCtx} variant="compact" />
            : <SpecialistEmptyState />}
        </div>
      )}

      <VoceTabs
        weekStats={{
          minutes: totalMinutes,
          workouts: workoutCount,
          meals: mealsCount,
          calories,
          checkins: checkinsCount,
          waterMl,
        }}
        streak={streak}
        monthActiveDates={Array.from(monthDates)}
        weeklyStreakWeeks={weeklyStreakWeeks}
        activitiesInStreak={activitiesInStreak}
        chartData={chartData}
        recentWorkouts={recentWorkoutsList}
        recentCheckins={recentCheckinsAll.data ?? []}
        tier={tier}
        newWorkoutsBadge={false}
        trophyCatalog={trophyCatalog}
        unlockedTrophyIds={unlockedTrophyIds}
      />
    </div>
  )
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
