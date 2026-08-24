import { NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { sendPushToUser } from '@/lib/push/send'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await request.json().catch(() => null)) as { final_content?: string } | null
  if (!body?.final_content || body.final_content.length > 1500) {
    return NextResponse.json(
      { error: 'Bad request: final_content required (≤1500 chars)' },
      { status: 400 },
    )
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('user_id', user.id)
    .maybeSingle()
  if (!profile || (profile.role !== 'doctor' && profile.role !== 'admin')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { data: doctor } = await supabase
    .from('doctors')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle()
  if (!doctor) return NextResponse.json({ error: 'Doctor required' }, { status: 403 })

  const { data: msg } = await supabase
    .from('specialist_messages')
    .select('id, status, doctor_id, patient_id')
    .eq('id', id)
    .maybeSingle()
  if (!msg || msg.doctor_id !== doctor.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }
  if (msg.status !== 'draft') {
    return NextResponse.json({ error: 'Already processed' }, { status: 400 })
  }

  const admin = createAdminClient()
  const now = new Date().toISOString()

  await admin
    .from('specialist_messages')
    .update({
      final_content: body.final_content,
      status: 'sent',
      reviewed_at: now,
      sent_at: now,
    })
    .eq('id', id)

  const { data: patient } = await admin
    .from('patients')
    .select('profile_id, profiles:profile_id(user_id, name)')
    .eq('id', msg.patient_id)
    .maybeSingle()
  const profileObj = patient?.profiles
    ? Array.isArray(patient.profiles)
      ? patient.profiles[0]
      : patient.profiles
    : null
  if (profileObj?.user_id) {
    try {
      const preview =
        body.final_content.length > 100
          ? body.final_content.slice(0, 97) + '…'
          : body.final_content
      await sendPushToUser(admin, {
        userId: profileObj.user_id,
        triggerType: 'checkin_reminder',
        payload: {
          title: 'Mensagem do seu especialista',
          body: preview,
          click_action: `/suporte?msg=${id}`,
          tag: `spec_msg_${id}`,
        },
      })
    } catch (err) {
      console.error('[spec-msg] push failed', err)
    }
  }

  return NextResponse.json({ ok: true })
}
