import { NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { createReview } from '@/lib/specialist/reviews'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('user_id', user.id)
    .single()
  if (!profile || (profile.role !== 'doctor' && profile.role !== 'admin')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await request.json().catch(() => null) as { planId?: string; patientId?: string; summary?: string } | null
  if (!body?.planId || !body?.patientId || typeof body?.summary !== 'string') {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  }

  // Resolve doctor_id do user
  const { data: doctor } = await supabase
    .from('doctors')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle()

  if (!doctor && profile.role === 'doctor') {
    return NextResponse.json({ error: 'Doctor not found' }, { status: 403 })
  }

  const doctorId = doctor?.id
  if (!doctorId) {
    return NextResponse.json({ error: 'Doctor required' }, { status: 400 })
  }

  // Confirma que esse doctor é assigned do patient (defesa em profundidade)
  const { data: patient } = await supabase
    .from('patients')
    .select('id, assigned_doctor_id')
    .eq('id', body.patientId)
    .maybeSingle()

  if (!patient || patient.assigned_doctor_id !== doctorId) {
    return NextResponse.json({ error: 'Patient not assigned to this doctor' }, { status: 403 })
  }

  const admin = createAdminClient()
  const result = await createReview(admin, {
    planId: body.planId,
    patientId: body.patientId,
    doctorId,
    summary: body.summary,
  })

  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 })

  return NextResponse.json({ ok: true, reviewId: result.reviewId })
}
