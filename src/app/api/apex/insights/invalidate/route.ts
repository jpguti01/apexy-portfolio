import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { invalidateOnEvent, INVALIDATION_EVENTS } from '@/lib/apex/insights/invalidation'

type Body = { eventType: string }

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json().catch(() => null) as Body | null
  if (!body?.eventType || !(INVALIDATION_EVENTS as string[]).includes(body.eventType)) {
    return NextResponse.json({ error: 'Bad request: invalid eventType' }, { status: 400 })
  }

  // Resolve patient_id from user
  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()
  if (!profile) return NextResponse.json({ ok: true })

  const { data: patient } = await supabase
    .from('patients')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle()
  if (!patient) return NextResponse.json({ ok: true })

  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })

  await invalidateOnEvent(supabase, patient.id, body.eventType as Parameters<typeof invalidateOnEvent>[2], today)

  return NextResponse.json({ ok: true })
}
