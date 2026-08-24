import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { sendWeeklyRecap } from '@/lib/email/client'

const CRON_SECRET = process.env.CRON_SECRET

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization') ?? ''
  if (!CRON_SECRET || authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createAdminClient()

  // Date math: this week = last 7 days; last week = 8-14 days ago
  const today = new Date()
  const sevenDaysAgo = new Date(today.getTime() - 7 * 86400000).toISOString().split('T')[0]
  const fourteenDaysAgo = new Date(today.getTime() - 14 * 86400000).toISOString().split('T')[0]

  // Fetch eligible patients: profile with weekly_recap_enabled + onboarding done
  const { data: profiles } = await supabase
    .from('profiles')
    .select(
      'id, user_id, name, weekly_recap_enabled, patients!profiles_id_fkey(id, onboarding_completed_at)',
    )
    .eq('role', 'patient')
    .eq('weekly_recap_enabled', true)
    .limit(500)

  if (!profiles || profiles.length === 0) {
    return NextResponse.json({ ok: true, sent: 0, skipped: 0 })
  }

  let sent = 0
  let skipped = 0
  let failed = 0

  for (const profile of profiles) {
    const patientList = Array.isArray(profile.patients)
      ? profile.patients
      : profile.patients
        ? [profile.patients]
        : []
    const patient = patientList[0]
    if (!patient || !patient.onboarding_completed_at) {
      skipped++
      continue
    }

    const userId = profile.user_id
    if (!userId) {
      skipped++
      continue
    }

    // Get user email from auth.users via admin
    const { data: authData } = await supabase.auth.admin.getUserById(userId)
    const email = authData?.user?.email
    if (!email) {
      skipped++
      continue
    }

    // Compute stats
    const stats = await computeRecapStats(
      supabase,
      patient.id,
      sevenDaysAgo,
      fourteenDaysAgo,
    )

    // Skip if zero engagement (silent is better than annoying)
    if (
      stats.streakDays === 0 &&
      stats.achievementsThisWeek.length === 0 &&
      stats.hydrationAvgMl === null
    ) {
      skipped++
      continue
    }

    try {
      await sendWeeklyRecap(email, {
        profileName: profile.name?.split(' ')[0] ?? 'amigo',
        title: 'Sua semana no Apexy',
        body: '',
        cta_href: '/hoje',
        stats,
      })
      sent++
    } catch (err) {
      console.error('[weekly-recap] send failed', { userId, err })
      failed++
    }
  }

  return NextResponse.json({ ok: true, sent, skipped, failed })
}

async function computeRecapStats(
  supabase: ReturnType<typeof createAdminClient>,
  patientId: string,
  sevenDaysAgo: string,
  fourteenDaysAgo: string,
) {
  // Streak: count consecutive days from today backwards
  const { data: recent } = await supabase
    .from('daily_checkins')
    .select('date, water_ml')
    .eq('patient_id', patientId)
    .order('date', { ascending: false })
    .limit(60)

  let streakDays = 0
  if (recent && recent.length > 0) {
    const todayStr = new Date().toISOString().split('T')[0]
    let cursor = todayStr
    for (const c of recent) {
      if (c.date === cursor) {
        streakDays++
        const cur = new Date(cursor + 'T12:00:00')
        cur.setDate(cur.getDate() - 1)
        cursor = cur.toISOString().split('T')[0]
      } else if (streakDays > 0) {
        break
      }
    }
  }

  // Streak last week: count from 7d ago backward
  let streakLastWeek = 0
  if (recent && recent.length > 0) {
    const lastWeekEnd = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0]
    let cursor = lastWeekEnd
    for (const c of recent) {
      if (c.date === cursor) {
        streakLastWeek++
        const cur = new Date(cursor + 'T12:00:00')
        cur.setDate(cur.getDate() - 1)
        cursor = cur.toISOString().split('T')[0]
      } else if (streakLastWeek > 0) {
        break
      }
    }
  }

  const streakDelta = streakDays - streakLastWeek

  // Hydration averages
  const thisWeek = (recent ?? []).filter((c) => c.date >= sevenDaysAgo)
  const lastWeek = (recent ?? []).filter(
    (c) => c.date >= fourteenDaysAgo && c.date < sevenDaysAgo,
  )

  function avgWater(rows: { water_ml: number | null }[]): number | null {
    const vals = rows.map((r) => r.water_ml).filter((v): v is number => v !== null)
    if (vals.length === 0) return null
    return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)
  }

  const hydrationAvgMl = avgWater(thisWeek)
  const hydrationLastWeekAvg = avgWater(lastWeek)
  const hydrationDelta =
    hydrationAvgMl !== null && hydrationLastWeekAvg !== null
      ? hydrationAvgMl - hydrationLastWeekAvg
      : null

  // Achievements this week
  const { data: achievements } = await supabase
    .from('user_achievements')
    .select('achievement_id, unlocked_at, achievements:achievement_id(id, title, difficulty)')
    .eq('patient_id', patientId)
    .gte('unlocked_at', sevenDaysAgo + 'T00:00:00')
    .order('unlocked_at', { ascending: false })

  type AchievementJoinRow = {
    achievements?: { id?: string; title?: string; difficulty?: string | null } | Array<{ id?: string; title?: string; difficulty?: string | null }> | null
  }

  const achievementsThisWeek = ((achievements ?? []) as AchievementJoinRow[])
    .map((a) => {
      const ach = a.achievements
        ? Array.isArray(a.achievements)
          ? a.achievements[0]
          : a.achievements
        : null
      if (!ach) return null
      return {
        id: ach.id as string,
        title: ach.title as string,
        difficulty: (ach.difficulty as string) ?? 'medio',
      }
    })
    .filter((a): a is { id: string; title: string; difficulty: string } => a !== null)

  // Next quest preview: just say "uma nova missão" since quests rotate by cron
  const nextQuestPreview = streakDays > 0 ? 'Uma nova missão pra continuar o ritmo.' : null

  return {
    streakDays,
    streakDelta,
    achievementsThisWeek,
    hydrationAvgMl,
    hydrationDelta,
    nextQuestPreview,
  }
}
