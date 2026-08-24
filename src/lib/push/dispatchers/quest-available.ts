import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import { isPushEligible } from '../eligibility'
import { sendPushToUser } from '../send'

/**
 * Dispara push "Sua missão de hoje está disponível" — chamado pelo cron de
 * quest-rotate após criar daily_quests do dia. Só envia pra users que tem
 * quest pending hoje.
 */
export async function dispatchQuestAvailable(
  supabaseAdmin: SupabaseClient<Database>,
): Promise<{ scanned: number; sent: number; skipped: number }> {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
  const hour = parseInt(new Date().toLocaleTimeString('en-CA', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hour12: false }).slice(0, 2), 10)

  // Get profiles + their patient + their pending quest of today (single query w/ joins)
  const { data: profiles } = await supabaseAdmin
    .from('profiles')
    .select('id, user_id, push_opt_in, push_quest_available_enabled, name')
    .eq('push_opt_in', true)
    .eq('push_quest_available_enabled', true)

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

    const { data: quest } = await supabaseAdmin
      .from('daily_quests')
      .select(`
        id, status,
        template:quest_templates(title)
      `)
      .eq('patient_id', patient.id)
      .eq('date', today)
      .eq('status', 'pending')
      .maybeSingle()

    if (!quest) {
      skipped++
      continue
    }

    // Skip shadow patients (no auth user)
    if (!p.user_id) {
      skipped++
      continue
    }

    const tpl = Array.isArray(quest.template) ? quest.template[0] : quest.template
    const questTitle = tpl?.title ?? 'Missão do dia'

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
      triggerType: 'quest_available',
      payload: {
        title: 'Sua missão de hoje',
        body: questTitle,
        click_action: '/hoje',
        tag: 'quest_available',
      },
    })

    if (result.sent > 0) sent++
    else skipped++
  }

  return { scanned: profiles.length, sent, skipped }
}
