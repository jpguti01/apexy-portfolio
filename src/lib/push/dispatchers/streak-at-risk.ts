import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import { isPushEligible } from '../eligibility'
import { sendPushToUser } from '../send'

/**
 * Dispara push "Streak em risco" — paciente com streak >= 3 e sem check-in até 21h.
 */
export async function dispatchStreakAtRisk(
  supabaseAdmin: SupabaseClient<Database>,
): Promise<{ scanned: number; sent: number; skipped: number }> {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
  const hour = parseInt(new Date().toLocaleTimeString('en-CA', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hour12: false }).slice(0, 2), 10)

  const { data: profiles } = await supabaseAdmin
    .from('profiles')
    .select('id, user_id, push_opt_in, push_streak_at_risk_enabled, name')
    .eq('push_opt_in', true)
    .eq('push_streak_at_risk_enabled', true)

  if (!profiles || profiles.length === 0) {
    return { scanned: 0, sent: 0, skipped: 0 }
  }

  let sent = 0
  let skipped = 0

  for (const p of profiles) {
    const { data: patient } = await supabaseAdmin
      .from('patients')
      .select('id')
      .eq('profile_id', p.id)
      .maybeSingle()
    if (!patient) {
      skipped++
      continue
    }

    // Already did checkin? Skip
    const { data: checkin } = await supabaseAdmin
      .from('daily_checkins')
      .select('id')
      .eq('patient_id', patient.id)
      .eq('date', today)
      .maybeSingle()
    if (checkin) {
      skipped++
      continue
    }

    // Compute streak: days consecutive from yesterday backwards
    const { data: history } = await supabaseAdmin
      .from('daily_checkins')
      .select('date')
      .eq('patient_id', patient.id)
      .order('date', { ascending: false })
      .limit(20)

    const dates = (history ?? []).map((c) => c.date)
    let streak = 0
    const yesterday = new Date(today + 'T12:00:00')
    yesterday.setDate(yesterday.getDate() - 1)
    let cursor = yesterday.toISOString().split('T')[0]
    for (const d of dates) {
      if (d === cursor) {
        streak++
        const cur = new Date(cursor + 'T12:00:00')
        cur.setDate(cur.getDate() - 1)
        cursor = cur.toISOString().split('T')[0]
      } else break
    }

    // Skip if streak < 3 (não é alto o suficiente pra "arriscar")
    if (streak < 3) {
      skipped++
      continue
    }

    // Skip shadow patients (no auth user)
    if (!p.user_id) {
      skipped++
      continue
    }

    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)
    const { count: dispatchedTodayCount } = await supabaseAdmin
      .from('push_dispatches')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', p.user_id)
      .gte('sent_at', todayStart.toISOString())

    const eligibility = isPushEligible({
      optIn: true,
      triggerEnabled: true,
      hourOfDay: hour,
      dispatchedTodayCount: dispatchedTodayCount ?? 0,
    })

    if (!eligibility.ok) {
      skipped++
      continue
    }

    const result = await sendPushToUser(supabaseAdmin, {
      userId: p.user_id,
      triggerType: 'streak_at_risk',
      payload: {
        title: `Sua streak de ${streak} dias está em risco`,
        body: 'Check-in rápido fecha o dia.',
        click_action: '/hoje',
        tag: 'streak_at_risk',
      },
    })

    if (result.sent > 0) sent++
    else skipped++
  }

  return { scanned: profiles.length, sent, skipped }
}
