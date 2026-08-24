import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { requirePortal } from '@/lib/auth/require'
import { PageHeader } from '@/components/doctor/page-header'
import { Pill2 } from '@/components/ui-2.0'
import { PulseGrid, type PulsePatient } from '@/components/doctor/pulse/pulse-grid'

export const metadata: Metadata = {
  title: 'Pulse Live · Apexy',
  description: 'Stream biométrico unificado dos seus pacientes em tempo real (beta).',
}

export const dynamic = 'force-dynamic'

interface PatientRow {
  id: string
  profiles:
    | { name: string | null; avatar_url: string | null; phone: string | null }
    | { name: string | null; avatar_url: string | null; phone: string | null }[]
    | null
}

function profileOf(row: PatientRow): { name: string; avatarUrl: string | null; phone: string | null } {
  const p = row.profiles
  if (!p) return { name: 'Paciente', avatarUrl: null, phone: null }
  const profile = Array.isArray(p) ? p[0] : p
  return {
    name: profile?.name?.trim() || 'Paciente',
    avatarUrl: profile?.avatar_url ?? null,
    phone: profile?.phone ?? null,
  }
}

export default async function PulseLivePage() {
  const { profile } = await requirePortal('doctor')
  const supabase = await createClient()

  const { data: doctor } = await supabase
    .from('doctors')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle()

  let patients: PulsePatient[] = []
  if (doctor?.id) {
    const { data } = await supabase
      .from('patients')
      .select('id, profiles!patients_profile_id_fkey(name, avatar_url, phone)')
      .eq('assigned_doctor_id', doctor.id)
      .order('created_at', { ascending: false })
      .limit(12)
    patients = (data ?? []).map((row) => {
      const prof = profileOf(row as PatientRow)
      return { id: row.id, name: prof.name, avatarUrl: prof.avatarUrl, phone: prof.phone }
    })
  }

  return (
    <div data-design="2.0" className="px-4 md:px-6 py-6 md:py-8 max-w-screen-2xl mx-auto">
      <PageHeader
        title="Pulse Live"
        subtitle={
          <span className="inline-flex items-center gap-2 flex-wrap">
            <Pill2 tone="accent" soft size="xs">BETA · STREAM BIOMÉTRICO</Pill2>
            <span>HRV · FC · sono · stress · em tempo real</span>
          </span>
        }
      />
      <PulseGrid patients={patients} />
    </div>
  )
}
