import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { detectTriggers, generateDraft } from '@/lib/specialist-messages'
import type { Database } from '@/types/database'

const CRON_SECRET = process.env.CRON_SECRET

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization') ?? ''
  if (!CRON_SECRET || authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createAdminClient()
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })

  const { data: masters } = await supabase
    .from('patients')
    .select('id, assigned_doctor_id, profile_id')
    .eq('subscription_tier', 'master')
    .not('assigned_doctor_id', 'is', null)

  if (!masters || masters.length === 0) {
    return NextResponse.json({ ok: true, scanned: 0, drafts_created: 0 })
  }

  let drafts_created = 0
  let scanned = 0

  for (const patient of masters) {
    if (!patient.assigned_doctor_id) continue
    scanned++

    const state = await computePatientState(
      supabase,
      patient.id,
      patient.assigned_doctor_id,
      today,
    )
    const triggers = detectTriggers(state)

    if (triggers.length === 0) continue

    const { data: doctor } = await supabase
      .from('doctors')
      .select('id, voice_examples, profiles:profile_id(name)')
      .eq('id', patient.assigned_doctor_id)
      .maybeSingle()
    if (!doctor) continue

    const docProfile = doctor.profiles
      ? Array.isArray(doctor.profiles)
        ? doctor.profiles[0]
        : doctor.profiles
      : null
    const doctorName = docProfile?.name ?? 'Especialista'

    const { data: profile } = await supabase
      .from('profiles')
      .select('name')
      .eq('id', patient.profile_id)
      .maybeSingle()
    const patientFirstName = profile?.name?.split(' ')[0] ?? 'Paciente'

    for (const trigger of triggers) {
      const draft = await generateDraft(trigger.type, trigger.payload, {
        doctorName,
        patientFirstName,
        voiceExamples: doctor.voice_examples ?? [],
      })
      if (!draft) continue

      await supabase.from('specialist_messages').insert({
        doctor_id: trigger.doctorId,
        patient_id: trigger.patientId,
        trigger_type: trigger.type,
        trigger_payload: trigger.payload as Database['public']['Tables']['specialist_messages']['Insert']['trigger_payload'],
        draft_content: draft,
        status: 'draft',
      })
      drafts_created++
    }
  }

  return NextResponse.json({ ok: true, scanned, drafts_created })
}

async function computePatientState(
  supabase: ReturnType<typeof createAdminClient>,
  patientId: string,
  doctorId: string,
  today: string,
) {
  const { data: checkins } = await supabase
    .from('daily_checkins')
    .select('date, water_ml')
    .eq('patient_id', patientId)
    .order('date', { ascending: false })
    .limit(7)

  const dates = (checkins ?? []).map((c) => c.date)
  const lastCheckinDate = dates.length > 0 ? dates[0] : null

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

  const recent3 = (checkins ?? []).slice(0, 3)
  const recentHydrationMl =
    recent3.length === 3 ? recent3.map((c) => c.water_ml ?? 0) : []

  const { data: review } = await supabase
    .from('nutrition_plan_reviews')
    .select('created_at, summary')
    .eq('patient_id', patientId)
    .eq('doctor_id', doctorId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  const lastReview = review
    ? { date: review.created_at.slice(0, 10), summary: review.summary }
    : null

  const dayAgoIso = new Date(Date.now() - 86400000).toISOString()
  const { data: appt } = await supabase
    .from('appointments')
    .select('created_at, type, status')
    .eq('patient_id', patientId)
    .eq('doctor_id', doctorId)
    .eq('type', 'primeira_consulta')
    .eq('status', 'confirmed')
    .gte('created_at', dayAgoIso)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  const recentFirstConsultation = appt
    ? { date: appt.created_at.slice(0, 10) }
    : null

  const { data: firedToday } = await supabase
    .from('specialist_messages')
    .select('trigger_type')
    .eq('patient_id', patientId)
    .gte('created_at', today + 'T00:00:00')

  const firedSet = new Set((firedToday ?? []).map((m) => m.trigger_type as string))

  return {
    patientId,
    doctorId,
    currentStreak: streak,
    recentHydrationMl,
    waterGoalMl: 3000,
    lastCheckinDate,
    todayDate: today,
    lastReview,
    recentFirstConsultation,
    hasFiredStreakToday: firedSet.has('streak_milestone'),
    hasFiredHydrationToday: firedSet.has('hydration_drop'),
    hasFiredCheckinGapToday: firedSet.has('checkin_gap'),
    hasFiredReviewFollowupToday: firedSet.has('plan_revision_followup'),
    hasFiredPostConsultationToday: firedSet.has('post_first_consultation'),
  }
}
