import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { pickQuestTemplate, getRecentTemplateSlugs } from '@/lib/quests'
import { dispatchQuestAvailable } from '@/lib/push'

const CRON_SECRET = process.env.CRON_SECRET

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization') ?? ''
  if (!CRON_SECRET || authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createAdminClient()
  const today = new Date().toISOString().split('T')[0]

  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - 30)
  const cutoffStr = cutoff.toISOString().split('T')[0]

  const { data: activeCheckins } = await supabase
    .from('daily_checkins')
    .select('patient_id')
    .gte('date', cutoffStr)

  const activePatientIds = Array.from(new Set((activeCheckins ?? []).map((c) => c.patient_id)))

  if (activePatientIds.length === 0) {
    return NextResponse.json({ ok: true, assigned: 0, skipped: 0 })
  }

  const { data: rawPool } = await supabase
    .from('quest_templates')
    .select('id, slug, is_active, tier_floor, reward_tokens')
    .eq('is_active', true)

  if (!rawPool || rawPool.length === 0) {
    return NextResponse.json({ ok: true, assigned: 0, skipped: activePatientIds.length, reason: 'empty_pool' })
  }

  const pool = rawPool.map((t) => ({
    ...t,
    tier_floor: (t.tier_floor ?? 'free') as 'free' | 'pro' | 'master',
  }))

  let assigned = 0
  let skipped = 0

  for (const patientId of activePatientIds) {
    const { data: existing } = await supabase
      .from('daily_quests')
      .select('id')
      .eq('patient_id', patientId)
      .eq('date', today)
      .maybeSingle()

    if (existing) {
      skipped++
      continue
    }

    const { data: patient } = await supabase
      .from('patients')
      .select('subscription_tier')
      .eq('id', patientId)
      .maybeSingle()

    const tier = (patient?.subscription_tier ?? 'free') as 'free' | 'pro' | 'master'

    const recentSlugs = await getRecentTemplateSlugs(supabase, patientId, 14)

    const tpl = pickQuestTemplate(pool, recentSlugs, tier)
    if (!tpl) {
      skipped++
      continue
    }

    const tplFull = pool.find((p) => p.id === tpl.id)!

    await supabase.from('daily_quests').insert({
      patient_id: patientId,
      date: today,
      template_id: tpl.id,
      reward_tokens: tplFull.reward_tokens,
      status: 'pending',
    })

    assigned++
  }

  await supabase
    .from('daily_quests')
    .update({ status: 'expired' })
    .eq('status', 'pending')
    .lt('date', today)

  const pushResult = await dispatchQuestAvailable(supabase)
  return NextResponse.json({ ok: true, assigned, skipped, push: pushResult })
}
