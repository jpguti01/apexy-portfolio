import { NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { computeEligibility, executeStreakSave } from '@/lib/streak-protection'

export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()
  if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { data: patient } = await supabase
    .from('patients')
    .select('id, streak_saves_used_count, streak_saves_quota_month, tokens_balance')
    .eq('profile_id', profile.id)
    .maybeSingle()
  if (!patient) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const today = new Date()
  const todayStr = today.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
  const yesterday = new Date(today.getTime() - 86400000)
  const yesterdayStr = yesterday.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })

  const { data: checkins } = await supabase
    .from('daily_checkins')
    .select('date')
    .eq('patient_id', patient.id)
    .order('date', { ascending: false })
    .limit(20)

  const dates = (checkins ?? []).map((c) => c.date)

  let streak = 0
  let cursor = yesterdayStr
  for (const d of dates) {
    if (d === cursor) {
      streak++
      const cur = new Date(cursor + 'T12:00:00')
      cur.setDate(cur.getDate() - 1)
      cursor = cur.toISOString().split('T')[0]
    } else {
      break
    }
  }

  const lastCheckinDate = dates.length > 0 ? dates[0] : null

  const currentMonth = todayStr.slice(0, 7)
  const usedThisMonth = patient.streak_saves_quota_month === currentMonth
    ? (patient.streak_saves_used_count ?? 0)
    : 0

  const hour = parseInt(today.toLocaleTimeString('en-CA', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hour12: false }).slice(0, 2), 10)

  const eligibility = computeEligibility({
    streakDays: streak,
    lastCheckinDate,
    todayDate: todayStr,
    hourOfDay: hour,
    savesUsedThisMonth: usedThisMonth,
    tokensBalance: patient.tokens_balance ?? 0,
  })

  if (!eligibility.canSave) {
    return NextResponse.json({ error: eligibility.reason }, { status: 400 })
  }

  const admin = createAdminClient()
  const result = await executeStreakSave(admin, {
    patientId: patient.id,
    yesterdayDate: yesterdayStr,
  })

  if (!result.ok) {
    return NextResponse.json({ error: result.reason ?? 'failed' }, { status: 500 })
  }

  return NextResponse.json({
    ok: true,
    cost: result.cost,
    newBalance: result.newBalance,
  })
}
