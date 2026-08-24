import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import { isPushEligible } from '../eligibility'
import { sendPushToUser } from '../send'

/**
 * Dispara push "Lembrete de check-in" pra users que não fizeram check-in hoje.
 * Chamado pelo cron /api/cron/push-checkin-reminder.
 *
 * Filosofia: respeita opt-in, sub-toggle, quiet hours, cap diário.
 * Skip silencioso por trás dessas guardas (eligibility result).
 */
export async function dispatchCheckinReminder(
  supabaseAdmin: SupabaseClient<Database>,
): Promise<{ scanned: number; sent: number; skipped: number }> {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
  const hour = parseInt(new Date().toLocaleTimeString('en-CA', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hour12: false }).slice(0, 2), 10)

  // Get all opted-in users who have checkin_reminder enabled
  const { data: profiles } = await supabaseAdmin
    .from('profiles')
    .select('id, user_id, push_opt_in, push_checkin_reminder_enabled, name')
    .eq('push_opt_in', true)
    .eq('push_checkin_reminder_enabled', true)

  if (!profiles || profiles.length === 0) {
    return { scanned: 0, sent: 0, skipped: 0 }
  }

  let sent = 0
  let skipped = 0

  for (const p of profiles) {
    // Resolve patient_id
    const { data: patient } = await supabaseAdmin
      .from('patients')
      .select('id')
      .eq('profile_id', p.id)
      .maybeSingle()
    if (!patient) {
      skipped++
      continue
    }

    // Skip if already did checkin today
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

    // Skip shadow patients (no auth user)
    if (!p.user_id) {
      skipped++
      continue
    }

    // Count today's dispatches for this user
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
      triggerType: 'checkin_reminder',
      payload: {
        title: 'Falta seu check-in de hoje',
        body: `${p.name?.split(' ')[0] ?? 'Você'}, 1 minuto pra fechar mais um dia.`,
        click_action: '/hoje',
        tag: 'checkin_reminder',
      },
    })

    if (result.sent > 0) sent++
    else skipped++
  }

  return { scanned: profiles.length, sent, skipped }
}
