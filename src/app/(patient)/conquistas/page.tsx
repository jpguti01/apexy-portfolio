import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getAllAchievements, getAchievementsProgress } from '@/lib/achievements/actions'
import { getTierForLevel } from '@/lib/achievements/tiers'
import { getUserChallenges } from '@/lib/challenges/queries'
import { periodDateRange } from '@/lib/challenges/period'
import { AchievementsShowcase } from './showcase'
import { PageHeader } from '@/components/doctor/page-header'
import { ConquistasHero } from '@/components/patient/conquistas/conquistas-hero'
import {
  CompetitionArena,
  type ArenaRankRow,
} from '@/components/patient/conquistas/competition-arena'

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>

type ProfileLite = {
  id: string
  user_id: string
  name: string | null
  avatar_url: string | null
}

async function loadArenaLeaderboard(
  supabase: SupabaseServerClient,
  me: ProfileLite,
): Promise<ArenaRankRow[]> {
  const { data: followedRows } = await supabase
    .from('follows')
    .select('following_id')
    .eq('follower_id', me.id)

  const profileIds = Array.from(
    new Set([me.id, ...((followedRows ?? []) as Array<{ following_id: string }>).map((r) => r.following_id)]),
  )

  if (profileIds.length === 0) return []

  const { data: patients } = await supabase
    .from('patients')
    .select('id, profile_id')
    .in('profile_id', profileIds)

  const patientRows = (patients ?? []) as Array<{ id: string; profile_id: string }>
  if (patientRows.length === 0) {
    return [
      {
        userId: me.user_id,
        name: me.name ?? 'Voce',
        avatarUrl: me.avatar_url,
        score: 0,
        scoreLabel: 'Comece com o primeiro registro da semana',
        isMe: true,
      },
    ]
  }

  const patientIds = patientRows.map((p) => p.id)
  const range = periodDateRange('weekly')

  const [{ data: profiles }, { data: workouts }, { data: checkins }] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, user_id, name, avatar_url')
      .in('id', profileIds),
    supabase
      .from('workout_completions')
      .select('patient_id')
      .in('patient_id', patientIds)
      .gte('date', range.start)
      .lt('date', range.endExclusive),
    supabase
      .from('daily_checkins')
      .select('patient_id, date, water_ml')
      .in('patient_id', patientIds)
      .gte('date', range.start)
      .lt('date', range.endExclusive),
  ])

  const profileById = new Map(
    ((profiles ?? []) as ProfileLite[]).map((profile) => [profile.id, profile]),
  )
  const workoutCount = new Map<string, number>()
  for (const row of (workouts ?? []) as Array<{ patient_id: string }>) {
    workoutCount.set(row.patient_id, (workoutCount.get(row.patient_id) ?? 0) + 1)
  }

  const checkinDays = new Map<string, Set<string>>()
  const hydrationDays = new Map<string, number>()
  for (const row of (checkins ?? []) as Array<{ patient_id: string; date: string; water_ml: number | null }>) {
    const set = checkinDays.get(row.patient_id) ?? new Set<string>()
    set.add(row.date)
    checkinDays.set(row.patient_id, set)
    if ((row.water_ml ?? 0) >= 3000) {
      hydrationDays.set(row.patient_id, (hydrationDays.get(row.patient_id) ?? 0) + 1)
    }
  }

  return patientRows
    .map((patient) => {
      const profile = profileById.get(patient.profile_id)
      const workoutsDone = workoutCount.get(patient.id) ?? 0
      const checkinsDone = checkinDays.get(patient.id)?.size ?? 0
      const hydratedDone = hydrationDays.get(patient.id) ?? 0
      const score = workoutsDone * 120 + checkinsDone * 45 + hydratedDone * 30
      return {
        userId: profile?.user_id ?? me.user_id,
        name: profile?.name ?? 'Atleta Apexy',
        avatarUrl: profile?.avatar_url ?? null,
        score,
        scoreLabel: `${workoutsDone} treinos · ${checkinsDone} check-ins · ${hydratedDone} hidratacao`,
        isMe: patient.profile_id === me.id,
      }
    })
    .sort((a, b) => b.score - a.score || Number(b.isMe) - Number(a.isMe) || a.name.localeCompare(b.name))
    .slice(0, 8)
}

export default async function ConquistasPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, user_id, name, avatar_url')
    .eq('user_id', user.id)
    .single()

  if (!profile) redirect('/login')

  const { data: patient } = await supabase
    .from('patients')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle()

  const { data: creator } = await supabase
    .from('creator_profiles')
    .select('profile_id')
    .eq('profile_id', profile.id)
    .maybeSingle()

  if (!patient && !creator) redirect('/login')

  const [data, progressMap, challenges, leaderboard] = await Promise.all([
    getAllAchievements({
      profileId: profile.id,
      patientId: patient?.id ?? null,
    }),
    patient?.id
      ? getAchievementsProgress(patient.id, 12)
      : Promise.resolve({} as Record<string, { current: number; target: number }>),
    patient?.id ? getUserChallenges(supabase, patient.id) : Promise.resolve([]),
    patient?.id
      ? loadArenaLeaderboard(supabase, profile as ProfileLite)
      : Promise.resolve([]),
  ])
  const currentTier = getTierForLevel(data.level)

  return (
    <div data-design="2.0" className="mx-auto max-w-7xl px-4 pt-8 pb-40 md:px-6 md:pt-10">
      <PageHeader title="Conquistas" subtitle="Sua jornada e marcos no Apex" />
      <ConquistasHero
        xp={data.xp}
        level={data.level}
        unlockedCount={data.unlocked.length}
        totalCount={data.achievements.length}
        pendingRewardsCount={0}
      />
      <CompetitionArena
        challenges={challenges}
        leaderboard={leaderboard}
        referralCode={data.referralCode}
        currentTier={currentTier}
        currentLevel={data.level}
      />
      <AchievementsShowcase
        achievements={data.achievements}
        unlocked={data.unlocked}
        xp={data.xp}
        level={data.level}
        referralCode={data.referralCode}
        referralCount={data.referralCount}
        patientId={patient?.id ?? null}
        progressMap={progressMap}
      />
    </div>
  )
}
