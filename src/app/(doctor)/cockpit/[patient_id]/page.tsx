import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Eye } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { requirePortal } from '@/lib/auth/require'
import type { DashboardLayout } from '@/lib/cockpit/edit-mode'
import { CockpitSpecialistView } from './_components/cockpit-specialist-view'

interface Props {
  params: Promise<{ patient_id: string }>
}

/**
 * Doctor Cockpit Live — specialist abre o /hoje do paciente em modo
 * co-edição. Vê o layout atual em tempo real (via Supabase Realtime channel),
 * pode arrastar/redimensionar widgets, e mudanças broadcast pro paciente.
 *
 * Authorization: validado server-side via assigned_doctor_id matching.
 * Se specialist não tem assignment ativo nesse paciente → notFound().
 */
export default async function DoctorCockpitPage({ params }: Props) {
  const { patient_id } = await params
  const { profile: doctorProfile } = await requirePortal('doctor')
  const supabase = await createClient()

  // Caller deve ser doctor com assignment ativo nesse paciente
  const { data: currentDoctor } = await supabase
    .from('doctors')
    .select('id, profile_id')
    .eq('profile_id', doctorProfile.id)
    .maybeSingle()
  if (!currentDoctor) redirect('/login')

  type PatientRow = {
    id: string
    profile_id: string
    assigned_doctor_id: string | null
    dashboard_layout: DashboardLayout | null
  }
  const { data: patientRaw } = await supabase
    .from('patients')
    .select('id, profile_id, assigned_doctor_id, dashboard_layout')
    .eq('id', patient_id)
    .maybeSingle()
  const patient = patientRaw as unknown as PatientRow | null

  if (!patient) notFound()
  if (patient.assigned_doctor_id !== currentDoctor.id) {
    // Especialista sem assignment ativo
    notFound()
  }

  // Fetch patient name pra header
  const { data: patientProfileRaw } = await supabase
    .from('profiles')
    .select('name, avatar_url')
    .eq('id', patient.profile_id)
    .maybeSingle()
  const patientProfile = patientProfileRaw as { name: string | null; avatar_url: string | null } | null

  return (
    <div className="min-h-screen bg-[var(--color-bg,#1a1a1f)] text-[var(--color-text)]">
      <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-bg,#1a1a1f)]/95 backdrop-blur-xl">
        <div className="flex items-center justify-between px-6 py-4 max-w-[1600px] mx-auto">
          <div className="flex items-center gap-3">
            <Link
              href={`/pacientes/${patient.id}`}
              className="h-9 w-9 rounded-full border border-[var(--color-border)] flex items-center justify-center text-[var(--color-muted)] hover:bg-[var(--material-card)]"
              aria-label="Voltar pro perfil do paciente"
            >
              <ArrowLeft className="size-4" />
            </Link>
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-brand-primary">
                Co-edit ao vivo
              </div>
              <h1 className="font-syne text-xl text-white">
                Cockpit de {patientProfile?.name ?? 'paciente'}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-[var(--color-muted)]">
            <Eye className="size-3.5" />
            <span className="hidden sm:inline">Modo Specialist · paciente vê suas mudanças em tempo real</span>
          </div>
        </div>
      </header>

      <CockpitSpecialistView
        patientProfileId={patient.profile_id}
        patientName={patientProfile?.name ?? 'paciente'}
        currentProfileId={doctorProfile.id}
        initialLayout={patient.dashboard_layout}
      />
    </div>
  )
}
