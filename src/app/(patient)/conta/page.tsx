import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { ArrowRight, UserCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { AccountSettings } from '@/components/patient/account-settings'
import { HelpMenuMobile } from '@/components/help/help-menu-mobile'
import { FeedbackButton } from '@/components/patient/feedback-button'
import { ThemePicker } from '@/components/theme/theme-picker'
import { PageHeader } from '@/components/doctor/page-header'
import { ContextualTutorialHint } from '@/components/academy/contextual-tutorial-hint'

export default async function ContaPage() {
  const t = await getTranslations('account')
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, name, phone, avatar_url, role')
    .eq('user_id', user.id)
    .single()

  if (!profile) redirect('/login')

  const { data: patient } = await supabase
    .from('patients')
    .select('id, goal, birth_date, subscription_tier, subscription_expires_at, needs_master_selection')
    .eq('profile_id', profile.id)
    .maybeSingle()

  const plan = (patient?.subscription_tier ?? 'free') as 'free' | 'pro' | 'master'
  const subscriptionExpiresAt = patient?.subscription_expires_at ?? null
  const needsMasterSelection = patient?.needs_master_selection ?? false

  // Specialist assignment ativo
  const { data: assignment } = patient
    ? await supabase
        .from('specialist_assignments')
        .select('tier, doctor_id, started_at')
        .eq('patient_id', patient.id)
        .is('ended_at', null)
        .order('started_at', { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null }

  let specialist: { name: string; avatar_url: string | null; user_id: string; specialty: string | null } | null = null
  if (assignment?.doctor_id) {
    const { data: doctorRow } = await supabase
      .from('doctors')
      .select('specialty, profile_id, profiles!inner(name, avatar_url, user_id)')
      .eq('id', assignment.doctor_id)
      .maybeSingle()
    if (doctorRow) {
      const prof = Array.isArray(doctorRow.profiles) ? doctorRow.profiles[0] : doctorRow.profiles
      if (prof) {
        specialist = {
          name: prof.name ?? 'Especialista',
          avatar_url: prof.avatar_url ?? null,
          user_id: prof.user_id ?? '',
          specialty: doctorRow.specialty ?? null,
        }
      }
    }
  }

  return (
    <div data-design="2.0" className="pb-40 pt-10 md:pt-16 max-w-2xl mx-auto px-6">
      <PageHeader title={t('page_title')} subtitle={t('subtitle')} />

      <AccountSettings
        userId={user.id}
        profileId={profile.id}
        email={user.email ?? ''}
        name={profile.name ?? ''}
        phone={profile.phone ?? ''}
        avatarUrl={profile.avatar_url ?? ''}
        goal={patient?.goal ?? ''}
        birthDate={patient?.birth_date ?? ''}
        plan={plan}
        subscriptionExpiresAt={subscriptionExpiresAt}
      />

      {specialist && assignment && (
        <section className="mt-8 bg-[var(--material-card)] border border-brand-primary-soft-20 rounded-cardLg p-5">
          <p className="font-syne text-[10px] font-bold tracking-[0.14em] uppercase text-brand-primary mb-3">
            Seu especialista
          </p>
          <div className="flex items-center gap-4">
            {specialist.avatar_url ? (

              <img
                src={specialist.avatar_url}
                alt={specialist.name}
                className="w-14 h-14 rounded-full object-cover border-2 border-brand-primary-soft-30"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-brand-primary-soft-10 border-2 border-brand-primary-soft-30 flex items-center justify-center">
                <UserCircle size={28} className="text-brand-primary" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="font-syne font-extrabold text-text-primary truncate">{specialist.name}</p>
              <p className="text-xs text-text-muted">
                {specialist.specialty ?? 'Especialista'}
                {' · '}
                <span className="text-brand-primary font-semibold uppercase tracking-wide">
                  {assignment.tier === 'master' ? 'Master' : 'Pro'}
                </span>
              </p>
            </div>
            {specialist.user_id && (
              <Link
                href={`/atleta/${specialist.user_id}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-primary hover:opacity-80 transition-opacity whitespace-nowrap"
              >
                Ver perfil <ArrowRight size={12} />
              </Link>
            )}
          </div>
        </section>
      )}

      {needsMasterSelection && !specialist && (
        <section className="mt-8 border border-brand-primary-soft-30 rounded-cardLg p-5" style={{ background: "linear-gradient(135deg, rgb(var(--color-primary-rgb) / 0.10), rgba(156,200,74,0.10))" }}>
          <p className="font-syne text-[10px] font-bold tracking-[0.14em] uppercase text-brand-primary mb-2">
            Próximo passo
          </p>
          <p className="text-sm text-text-primary mb-1 font-semibold">
            Escolha seu especialista Master
          </p>
          <p className="text-xs text-text-muted">
            Nossa equipe está identificando o melhor profissional para você e vai confirmar o vínculo quando a seleção estiver pronta.
          </p>
        </section>
      )}

      <section className="mt-8">
        <ThemePicker />
      </section>

      <section className="mt-8 space-y-3">
        <h2 className="font-syne text-sm font-semibold text-text-muted uppercase tracking-[0.12em] mb-3">
          {t('help_section')}
        </h2>
        <HelpMenuMobile portal="patient" userName={profile.name ?? undefined} />
        <FeedbackButton />
      </section>
      <ContextualTutorialHint routeMatch="/conta" />
    </div>
  )
}
