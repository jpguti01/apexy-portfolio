// POST /api/dashboard-layout/collab/start
//
// Cria session de collaborative editing entre specialist e patient.
// Caller pode ser:
//  - O próprio paciente (start = "open cockpit for collab"), OU
//  - O specialist com assignment ativo nesse paciente
//
// Server valida permissão antes de inserir em dashboard_collab_sessions.

import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createAdminClient, createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

const BodySchema = z.object({
  patient_profile_id: z.string().uuid(),
})

export async function POST(req: Request): Promise<NextResponse> {
  const sb = await createClient()
  const {
    data: { user },
  } = await sb.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  let body: z.infer<typeof BodySchema>
  try {
    body = BodySchema.parse(await req.json())
  } catch (err) {
    return NextResponse.json({ error: 'invalid_body', detail: String(err).slice(0, 300) }, { status: 400 })
  }

  const { data: callerProfileRaw } = await sb
    .from('profiles')
    .select('id, role')
    .eq('user_id', user.id)
    .maybeSingle()
  const callerProfile = callerProfileRaw as { id: string; role: string } | null
  if (!callerProfile) return NextResponse.json({ error: 'profile_not_found' }, { status: 404 })

  const admin = createAdminClient()

  // Authorization: caller é o próprio paciente OU é specialist com assignment ativo
  if (callerProfile.id !== body.patient_profile_id) {
    // Check specialist assignment
    type PatientRow = { id: string; profile_id: string; assigned_doctor_id: string | null }
    const { data: patientRaw } = await admin
      .from('patients')
      .select('id, profile_id, assigned_doctor_id')
      .eq('profile_id', body.patient_profile_id)
      .maybeSingle()
    const patient = patientRaw as PatientRow | null
    if (!patient) return NextResponse.json({ error: 'patient_not_found' }, { status: 404 })

    // Specialist precisa estar assigned como doctor
    type DoctorRow = { id: string; profile_id: string }
    const { data: doctorRaw } = await admin
      .from('doctors')
      .select('id, profile_id')
      .eq('profile_id', callerProfile.id)
      .maybeSingle()
    const doctor = doctorRaw as DoctorRow | null
    if (!doctor || patient.assigned_doctor_id !== doctor.id) {
      return NextResponse.json(
        { error: 'forbidden', message: 'Specialist sem assignment ativo neste paciente' },
        { status: 403 },
      )
    }
  }

  // Determine specialist_profile_id (callerProfile.id se é specialist, senão null)
  const specialistProfileId =
    callerProfile.id !== body.patient_profile_id ? callerProfile.id : callerProfile.id

  // Insert session
  type SessionRow = { id: string }
  const { data: sessionRaw, error } = await admin
    .from('dashboard_collab_sessions' as never)
    .insert({
      patient_profile_id: body.patient_profile_id,
      specialist_profile_id: specialistProfileId,
    } as never)
    .select('id')
    .single()
  if (error) {
    return NextResponse.json({ error: 'insert_failed', detail: error.message.slice(0, 200) }, { status: 500 })
  }
  const session = sessionRaw as SessionRow | null

  await admin.from('apex_audit').insert({
    profile_id: callerProfile.id,
    scope: 'dashboard',
    tool_name: 'collab_session_started',
    tool_input: { session_id: session?.id, patient_profile_id: body.patient_profile_id },
    success: true,
  })

  return NextResponse.json({
    session_id: session?.id,
    channel: `dashboard_collab_${body.patient_profile_id}`,
  })
}
