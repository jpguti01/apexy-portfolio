import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { requirePortal } from '@/lib/auth/require'
import PatientShell from '@/components/layout/PatientShell'
import { AchievementProvider } from '@/components/patient/achievement-provider'
import { TourMount } from '@/components/tutorial/tour-mount'
import { UpdatePopup } from '@/components/patient/update-popup'
import { isFeatureEnabled } from '@/lib/feature-flags'
import { TokenBalanceHeader } from '@/components/patient/tokens/token-balance-header'
import { getBalanceWithClient } from '@/lib/tokens'
import { ApexEventsProvider } from '@/components/apex-proactive/apex-events-provider'
import { getTierForLevel } from '@/lib/achievements/tiers'
import { ReduceMotionBootstrap } from '@/components/patient/aparencia/reduce-motion-bootstrap'
import { getLatestUnseenMessage } from '@/lib/specialist-messages'
import { PatientFloatingActions } from '@/components/patient/patient-floating-actions'
import { KonamiEasterEgg } from '@/components/patient/konami-easter-egg'
import { formatDisplayName } from '@/lib/display/name'

export default async function PacienteLayout({ children }: { children: React.ReactNode }) {
  // Defesa em profundidade: mesmo que o middleware falhe, aqui bloqueia.
  // Apenas role='patient' passa (admin NÃO acessa área do paciente).
  const { profile } = await requirePortal('patient')

  const supabase = await createClient()

  let level = 1
  let referralCode = ''
  let patientId = ''

  const [{ data: patient }, { data: motionProfile }] = await Promise.all([
    supabase
      .from('patients')
      .select('id, xp, level, referral_code, onboarding_completed_at, needs_master_selection, subscription_tier')
      .eq('profile_id', profile.id)
      .maybeSingle(),
    supabase
      .from('profiles')
      .select('reduce_motion_override')
      .eq('id', profile.id)
      .maybeSingle(),
  ])

  if (patient) {
    patientId = patient.id
    level = patient.level ?? 1
    referralCode = patient.referral_code ?? ''
  }

  const tier = (patient?.subscription_tier ?? 'free') as 'free' | 'pro' | 'master'

  // Durante o onboarding (paciente ainda não concluiu o questionário),
  // renderiza só o conteúdo: nada de PatientShell, AchievementProvider ou TourMount.
  // Isto evita o loop em que o TourMount empurra para /hoje e o middleware devolve para /onboarding.
  const onboardingDone = !!patient?.onboarding_completed_at
  if (!onboardingDone) {
    return <>{children}</>
  }

  // Force-redirect de Master sem assignment agora vive no proxy.ts (middleware).
  // Em Next.js 16 os headers internos x-invoke-path/next-url ficaram instáveis,
  // entao o gate antigo aqui sempre disparava redirect mesmo na propria pagina
  // de selecao -> loop. O middleware tem pathname direto via request.nextUrl
  // e e' onde o gate roda agora (search MASTER_SELECTION_PATH em src/proxy.ts).

  const needsTour = !profile.tutorial_completed_at
  const showCatalog = await isFeatureEnabled(supabase, 'catalog_enabled', profile.id)
  const visionEnabled = await isFeatureEnabled(supabase, 'vision_v1_enabled', profile.id)

  // Saldo de tokens — só busca quando a flag está on. O componente respeita a
  // mesma flag e renderiza nada caso contrário, mas evitamos o roundtrip extra
  // ao Supabase quando desabilitada para todos.
  const tokensEnabled = await isFeatureEnabled(supabase, 'tokens_engagement_enabled', profile.id)
  let tokensInitialBalance = 0
  if (tokensEnabled && patientId) {
    const snap = await getBalanceWithClient(supabase, patientId)
    tokensInitialBalance = snap.balance
  }

  let unseenSpecialistMessage: { id: string; content: string } | null = null
  if (tier === 'master' && patientId) {
    const msg = await getLatestUnseenMessage(supabase, patientId)
    if (msg) {
      unseenSpecialistMessage = {
        id: msg.id,
        content: msg.final_content ?? msg.draft_content,
      }
    }
  }

  return (
    <ApexEventsProvider>
      <ReduceMotionBootstrap override={(motionProfile?.reduce_motion_override ?? null) as 'off' | 'on' | null} />
      <PatientShell
        showCatalog={showCatalog}
        tier={tier}
        achievementTier={getTierForLevel(level)}
        patientLevel={level}
        unseenSpecialistMessage={unseenSpecialistMessage}
        avatarUrl={profile.avatar_url ?? null}
        patientName={formatDisplayName(profile.name, 'Você')}
        tokensSlot={
          <TokenBalanceHeader
            initialBalance={tokensInitialBalance}
            enabled={tokensEnabled}
          />
        }
      >
        <AchievementProvider level={level} referralCode={referralCode} patientId={patientId}>
          {children}
        </AchievementProvider>
        <Suspense fallback={null}>
          <TourMount needsTour={needsTour} audience="patient" />
        </Suspense>
        {!needsTour && <UpdatePopup />}
        <PatientFloatingActions visionEnabled={visionEnabled} />
        <KonamiEasterEgg />
      </PatientShell>
    </ApexEventsProvider>
  )
}
