import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { ChatExperience } from '@/components/patient/apex/chat-experience'
import {
  getMessageQuota,
  hasHumanSpecialist,
  currentWeekStart,
  type ApexTier,
} from '@/lib/apex/limits'
import { listPatientMessages } from '@/lib/specialist-messages'
import { SpecialistMessagesHistory } from '@/components/patient/specialist/specialist-messages-history'

export default async function SuportePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, name')
    .eq('user_id', user.id)
    .single()

  if (!profile) redirect('/login')

  const { data: patient } = await supabase
    .from('patients')
    .select('id, subscription_tier, goal, target_weight_kg')
    .eq('profile_id', profile.id)
    .maybeSingle()

  if (!patient) redirect('/onboarding')

  const tier = (patient.subscription_tier ?? 'free') as ApexTier
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
  const weekStart = currentWeekStart()

  const [{ data: history }, weekUsageRes, { data: todayCheckin }] = await Promise.all([
    supabase
      .from('chat_histories')
      .select('id, role, content, created_at')
      .eq('patient_id', patient.id)
      .order('created_at', { ascending: true })
      .limit(100),
    supabase
      .from('nutri_chat_usage')
      .select('message_count')
      .eq('patient_id', patient.id)
      .gte('date', weekStart),
    supabase
      .from('daily_checkins')
      .select('weight_kg, water_ml, trained, mood')
      .eq('patient_id', patient.id)
      .eq('date', today)
      .maybeSingle(),
  ])

  const used = (weekUsageRes.data ?? []).reduce(
    (acc: number, r: { message_count: number | null }) => acc + (r.message_count ?? 0),
    0
  )
  const weeklyLimit = getMessageQuota(tier)
  const remaining = Math.max(0, weeklyLimit - used)
  const subtitle = `${remaining} de ${weeklyLimit} mensagens esta semana`
  const showSpecialist = hasHumanSpecialist(tier)

  const specialistMessages =
    tier === 'master' ? await listPatientMessages(supabase, patient.id) : []

  return (
    <div
      className="flex flex-col max-w-2xl mx-auto w-full"
      style={{ height: '100dvh' }}
    >
      <header className="flex-shrink-0 flex items-center gap-3 pt-6 pb-4 px-5 border-b border-white/5">
        <Link
          href="/hoje"
          aria-label="Voltar"
          className="md:hidden p-2 -ml-2 rounded-lg hover:bg-[var(--material-active)] text-text-muted hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={18} />
        </Link>
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative w-11 h-11 rounded-full bg-gradient-to-br from-brand-accent to-brand-teal flex items-center justify-center flex-shrink-0">
            <span className="font-syne font-extrabold text-base text-app-bg">A</span>
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-brand-primary border-2 border-app-bg" />
          </div>
          <div className="min-w-0">
            <h1 className="font-syne text-lg font-extrabold text-text-primary leading-tight">Apex</h1>
            <p className="text-[11px] text-text-muted leading-tight">{subtitle}</p>
          </div>
        </div>
      </header>

      {specialistMessages.length > 0 && (
        <SpecialistMessagesHistory messages={specialistMessages} />
      )}

      <div className="flex-1 min-h-0 flex flex-col pb-[88px] md:pb-0">
        <ChatExperience
          patientId={patient.id}
          name={profile.name ?? ''}
          tier={tier}
          used={used}
          dailyLimit={weeklyLimit}
          goal={patient.goal ?? null}
          todayCheckin={todayCheckin ?? null}
          initialHistory={history ?? []}
          showSpecialist={showSpecialist}
        />
      </div>
    </div>
  )
}
