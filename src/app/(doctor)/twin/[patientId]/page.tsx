import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { requirePortal } from '@/lib/auth/require'
import { TwinScreen } from '@/components/doctor/twin/twin-screen'

export const metadata: Metadata = {
  title: 'Apex Twin · Apexy',
  description: 'Gêmeo digital do paciente — modelo metabólico personalizado.',
}

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ patientId: string }>
}

export default async function TwinPage({ params }: Props) {
  const { patientId } = await params
  const { profile } = await requirePortal('doctor')
  const supabase = await createClient()

  const { data: doctor } = await supabase
    .from('doctors')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle()
  if (!doctor?.id) notFound()

  const { data: patient, error } = await supabase
    .from('patients')
    .select('id, goal, current_weight_kg, target_weight_kg, assigned_doctor_id, profiles!patients_profile_id_fkey(name)')
    .eq('id', patientId)
    .single()
  if (error || !patient) notFound()

  // Doctors only see their own patients (admins are also allowed by requirePortal('doctor')).
  if (patient.assigned_doctor_id && patient.assigned_doctor_id !== doctor.id) {
    notFound()
  }

  const profileRow = Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles
  const name = profileRow?.name?.trim() || 'Paciente'

  return (
    <TwinScreen
      patient={{
        id: patient.id,
        name,
        goal: patient.goal ?? null,
        currentWeightKg: patient.current_weight_kg ?? null,
        targetWeightKg: patient.target_weight_kg ?? null,
      }}
    />
  )
}
