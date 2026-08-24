import { NextResponse } from 'next/server'
import { resolveCurrentDoctorId } from '@/lib/academy/ownership'
import { dispatchAppointmentReminders } from '@/lib/push'
import { createAdminClient, createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('user_id', user.id)
    .maybeSingle()

  if (profile?.role !== 'doctor' && profile?.role !== 'admin') {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  }

  const doctorId = await resolveCurrentDoctorId(supabase, user.id)
  if (!doctorId) return NextResponse.json({ error: 'doctor_not_found' }, { status: 412 })

  const result = await dispatchAppointmentReminders(createAdminClient(), { doctorId })
  return NextResponse.json({ ok: true, ...result })
}
