import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ProOnboardingOrchestrator } from '@/components/onboarding-pro/pro-onboarding-orchestrator'
import { councilFromSpecialty, parseCrn } from '@/components/onboarding-pro/prefill'
import type { ProForm, SpecialtyOption } from '@/components/onboarding-pro/types'
import { DEFAULT_PRO_FORM } from '@/components/onboarding-pro/types'

export const metadata: Metadata = {
  title: 'Cadastro Profissional | Apexy',
  description:
    'Em 5 minutos seu consultório digital está pronto. Verificação automática de conselho, IA configurada e listagem no marketplace.',
}

/**
 * Auth-gated entry to the 5-step pro onboarding.
 *
 * - Anonymous → redirected to /login
 * - Patient role → redirected to /hoje (wrong portal)
 * - Admin role → redirected to /saude
 * - Doctor role → renders orchestrator, prefilled with whatever we already
 *   captured at signup (name, council/registration, specialty)
 *
 * Doctors who already completed onboarding (is_listed_in_marketplace=true
 * AND have a bio) are redirected to /dashboard.
 */
export default async function SignupProPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, name, role')
    .eq('user_id', user.id)
    .single()

  if (!profile) redirect('/login')
  if (profile.role === 'patient') redirect('/hoje')
  if (profile.role === 'admin') redirect('/saude')
  if (profile.role !== 'doctor') redirect('/login')

  const { data: doctor } = await supabase
    .from('doctors')
    .select('id, crn, specialty, is_listed_in_marketplace')
    .eq('profile_id', profile.id)
    .maybeSingle()

  const { data: settings } = doctor
    ? await supabase
        .from('doctor_settings')
        .select('bio, price_primeira_consulta')
        .eq('doctor_id', doctor.id)
        .maybeSingle()
    : { data: null }

  // Fully-onboarded doctors go to the dashboard.
  if (doctor?.is_listed_in_marketplace && settings?.bio) {
    redirect('/dashboard')
  }

  // Specialty tag catalog filtered by the doctor's specialty (set at signup).
  // We also fetch any tags already attached so the user re-entering the flow
  // sees their previous selection pre-checked.
  let specialtyOptions: SpecialtyOption[] = []
  let preselectedSlugs: string[] = []
  if (doctor?.specialty) {
    const { data: tags } = await supabase
      .from('specialty_tags')
      .select('slug, label, emoji')
      .eq('specialty', doctor.specialty)
      .order('sort_order', { ascending: true })
    specialtyOptions = (tags ?? []).map((t) => ({
      slug: t.slug,
      label: t.label,
      emoji: t.emoji,
    }))

    const { data: existing } = await supabase
      .from('doctor_tags')
      .select('specialty_tags(slug)')
      .eq('doctor_id', doctor.id)
    preselectedSlugs = (existing ?? [])
      .map((row: { specialty_tags: { slug: string } | { slug: string }[] | null }) => {
        const st = row.specialty_tags
        if (!st) return null
        return Array.isArray(st) ? st[0]?.slug ?? null : st.slug
      })
      .filter((s): s is string => typeof s === 'string')
  }

  const { region, number } = parseCrn(doctor?.crn ?? null)
  const initialForm: Partial<ProForm> = {
    council: councilFromSpecialty(doctor?.specialty ?? null),
    council_region: region,
    council_number: number,
    display_name: profile.name?.split(' ')[0] ?? '',
    bio: settings?.bio ?? '',
    specialties: preselectedSlugs,
    price_brl:
      typeof settings?.price_primeira_consulta === 'number'
        ? settings.price_primeira_consulta
        : DEFAULT_PRO_FORM.price_brl,
  }

  return (
    <ProOnboardingOrchestrator
      initialForm={initialForm}
      specialtyOptions={specialtyOptions}
    />
  )
}
