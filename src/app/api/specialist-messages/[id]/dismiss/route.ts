import { NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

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
    .select('id, status, doctor_id')
    .eq('id', id)
    .maybeSingle()
  if (!msg || msg.doctor_id !== doctor.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }
  if (msg.status !== 'draft') {
    return NextResponse.json({ error: 'Already processed' }, { status: 400 })
  }

  const admin = createAdminClient()
  await admin
    .from('specialist_messages')
    .update({
      status: 'dismissed',
      dismissed_at: new Date().toISOString(),
    })
    .eq('id', id)

  return NextResponse.json({ ok: true })
}
