import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { Crown, MessageCircle } from 'lucide-react'
import Link from 'next/link'
import { UpgradeCheckoutInline } from '@/components/billing/upgrade-checkout-inline'
import { CurrentPlanHeader } from '@/components/patient/plano/current-plan-header'
import { BenefitsGrid } from '@/components/patient/plano/benefits-grid'
import { PatientPricingSection } from '@/components/patient/plano/patient-pricing-section'
import { PlanoFaq } from '@/components/patient/plano/plano-faq'
import { SubscriptionHistory } from '@/components/patient/plano/subscription-history'
import { PaymentHistory } from '@/components/patient/plano/payment-history'
import { UpgradeDeltaCard } from '@/components/patient/plano/upgrade-delta-card'
import { TrustStrip } from '@/components/patient/plano/trust-strip'
import { PatientApexRewards } from '@/components/patient/plano/patient-apex-rewards'
import { WhyApexy } from '@/components/patient/plano/why-apexy'
import { CompetitorComparison } from '@/components/patient/plano/competitor-comparison'
import { getTierForLevel } from '@/lib/achievements/tiers'
import { getServerCountry } from '@/lib/geo/server'
import {
  formatCheckoutPrice,
  formatSubscriptionPrice,
  resolveSubscriptionPrice,
} from '@/lib/pricing/catalog'
import { formatDisplayName } from '@/lib/display/name'

type Tier = 'free' | 'pro' | 'master'

export default async function PlanoProfissionalPage({
  searchParams,
}: {
  searchParams: Promise<{ upgrade?: string; period?: string }>
}) {
  const sp = await searchParams
  const upgradeParam = sp.upgrade === 'pro' || sp.upgrade === 'master' ? sp.upgrade : null
  const billingPeriod: 'monthly' | 'yearly' = sp.period === 'yearly' ? 'yearly' : 'monthly'

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, name, cpf, phone, country')
    .eq('user_id', user.id)
    .single()
  if (!profile) redirect('/login')

  const locale = await getLocale()
  const country = await getServerCountry(profile.country)

  const { data: patient } = await supabase
    .from('patients')
    .select('id, subscription_tier, subscription_started_at, subscription_expires_at, master_consultations_used_count, tokens_balance, tokens_earned_30d, level, referral_code')
    .eq('profile_id', profile.id)
    .maybeSingle()

  const tier = (patient?.subscription_tier ?? 'free') as Tier

  // Histórico de mudanças de plano.
  const { data: events } = patient
    ? await supabase
        .from('subscription_events')
        .select('from_tier, to_tier, reason, created_at')
        .eq('patient_id', patient.id)
        .order('created_at', { ascending: false })
        .limit(8)
    : { data: null }

  // Histórico de pagamentos — busca via padrão do external_id sub_<tier>_<patient_id>_*.
  const { data: payments } = patient
    ? await supabase
        .from('payments')
        .select('id, amount, status, paid_at, created_at, billing_period, external_id, abacatepay_link, payment_method, provider, provider_checkout_url, display_currency, display_amount_cents')
        .or(`external_id.like.sub_%_${patient.id}_%,external_id.like.paddle_patient_%_${patient.id}_%`)
        .order('created_at', { ascending: false })
        .limit(5)
    : { data: null }

  // Apex Rewards — count de recompensas disponíveis (status available/pending) pra header.
  const { count: availableRewardsCount } = patient
    ? await supabase
        .from('patient_rewards')
        .select('id', { count: 'exact', head: true })
        .eq('patient_id', patient.id)
        .in('status', ['available', 'pending'])
    : { count: 0 }

  const patientLevel = patient?.level ?? 1
  const achievementTier = getTierForLevel(patientLevel)

  const showCheckout = upgradeParam && tier !== upgradeParam && tier !== 'master'
  const checkoutPrice = upgradeParam
    ? resolveSubscriptionPrice({
        audience: 'patient',
        tier: upgradeParam,
        period: billingPeriod,
        country,
      })
    : null

  return (
    <div className="pb-40 pt-10 md:pt-16 max-w-5xl mx-auto px-6 space-y-10">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-1">
          <Crown size={24} className="text-brand-orange" />
          <h1 className="font-syne text-3xl font-extrabold text-text-primary">Plano Profissional</h1>
        </div>
        <p className="text-sm text-text-muted">
          Compare os planos, gerencie sua assinatura e acompanhe seus benefícios ativos.
        </p>
      </div>

      {/* Plano atual — header rico tier-aware */}
      <CurrentPlanHeader
        tier={tier}
        startedAt={patient?.subscription_started_at ?? null}
        expiresAt={patient?.subscription_expires_at ?? null}
        consultationsUsed={patient?.master_consultations_used_count ?? 0}
      />

      {/* Benefícios ativos vs bloqueados */}
      <BenefitsGrid tier={tier} />

      {/* Por que assinar — pain points + soluções (motivacional) */}
      <WhyApexy />

      {/* Comparativo factual com concorrentes */}
      <CompetitorComparison />

      {/* Upgrade delta — só aparece pra free/pro (Master não tem próximo tier) */}
      <UpgradeDeltaCard currentTier={tier} country={country} locale={locale} />

      {/* Checkout inline (quando upgrade= na URL e ainda não está nesse tier) */}
      {showCheckout && (
        <section id="checkout" className="scroll-mt-24">
          <UpgradeCheckoutInline
            endpoint="/api/billing/upgrade"
            targetTier={upgradeParam}
            price={(checkoutPrice?.checkoutAmountCents ?? 0) / 100}
            displayPrice={checkoutPrice ? formatSubscriptionPrice(checkoutPrice, locale) : undefined}
            checkoutPriceLabel={checkoutPrice ? formatCheckoutPrice(checkoutPrice) : undefined}
            billingCountry={country ?? undefined}
            billingPeriod={billingPeriod}
            customerName={formatDisplayName(profile.name, '')}
            customerEmail={user.email ?? ''}
            customerCpf={profile.cpf ?? ''}
            customerPhone={profile.phone ?? ''}
          />
        </section>
      )}

      {/* Comparativo de planos com toggle mensal/anual sempre visível */}
      <div id="planos" className="scroll-mt-24">
        <PatientPricingSection
          currentTier={tier}
          initialPeriod={billingPeriod}
          initialUpgrade={upgradeParam}
          country={country}
          locale={locale}
        />
      </div>

      {/* Trust strip — PIX seguro, sem fidelidade, LGPD */}
      <TrustStrip />

      {/* Pagamentos recentes (só aparece se houver) */}
      {payments && payments.length > 0 && (
        <PaymentHistory payments={payments} />
      )}

      {/* Histórico de mudanças de tier (só aparece se houver) */}
      {events && events.length > 0 && (
        <SubscriptionHistory events={events} />
      )}

      {/* Apex Rewards — programa de engajamento (tokens + tiers + indicação) */}
      <PatientApexRewards
        tokensBalance={patient?.tokens_balance ?? 0}
        tokensEarned30d={patient?.tokens_earned_30d ?? 0}
        availableRewardsCount={availableRewardsCount ?? 0}
        achievementTier={achievementTier}
        patientLevel={patientLevel}
        referralCode={patient?.referral_code ?? null}
      />

      {/* FAQ */}
      <PlanoFaq />

      {/* Suporte rodapé — fallback humano pra qualquer dúvida de billing */}
      <div className="rounded-card border border-[var(--color-hairline)] bg-[var(--color-bg2)]/40 px-5 py-4 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <MessageCircle size={18} className="text-brand-primary" />
          <p className="text-sm text-text-muted">
            Dúvida sobre cobrança, cancelamento ou troca de plano?
          </p>
        </div>
        <Link
          href="/suporte"
          className="font-syne text-xs font-bold text-brand-primary hover:underline"
        >
          Falar com a gente →
        </Link>
      </div>
    </div>
  )
}

/*
 * Legacy specialist presentation kept temporarily for reference while old
 * deployments drain. The active journey lives in /especialistas.
 *
type PlanSummary = {
  title: string | null
  valid_from: string | null
  valid_until: string | null
}

function SpecialistPlanHub({
  tier,
  specialistCtx,
  plan,
}: {
  tier: Tier
  specialistCtx: SpecialistContext | null
  plan: PlanSummary | null
}) {
  const isMaster = tier === 'master'

  return (
    <section id="especialista" className="scroll-mt-24 space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-purple-400/25 bg-purple-400/10 px-3 py-1 font-syne text-[10px] font-bold uppercase tracking-[0.16em] text-purple-200">
            <Sparkles size={12} />
            Hub Master
          </p>
          <h2 className="mt-3 font-syne text-2xl font-extrabold text-text-primary">
            Meu Especialista
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-text-muted">
            Acompanhamento humano, consulta, revisões e plano em um único lugar.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="#planos"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-purple-400/25 bg-purple-400/10 px-4 font-syne text-xs font-bold text-purple-200 transition-colors hover:bg-purple-400/15"
          >
            Ver planos <ArrowRight size={14} />
          </Link>
          <Link
            href="/meu-plano"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 font-syne text-xs font-bold text-text-primary transition-colors hover:border-white/20"
          >
            <FileText size={14} /> Meu plano
          </Link>
        </div>
      </div>

      {isMaster ? (
        specialistCtx ? (
          <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
            <SpecialistPanel context={specialistCtx} variant="hero" />
            <div className="space-y-4">
              <SpecialistStatusPanel ctx={specialistCtx} plan={plan} />
              <SpecialistActionsPanel ctx={specialistCtx} />
            </div>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
            <SpecialistEmptyState />
            <MasterMissingCard />
          </div>
        )
      ) : (
        <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
          {plan ? <ActivePlanSummary plan={plan} tier={tier} /> : <NoPlanYetCard tier={tier} />}
          <MasterUpgradeCard />
        </div>
      )}
    </section>
  )
}

function SpecialistStatusPanel({
  ctx,
  plan,
}: {
  ctx: SpecialistContext
  plan: PlanSummary | null
}) {
  return (
    <div className="rounded-cardLg border border-purple-400/25 bg-[linear-gradient(135deg,rgba(168,85,247,0.13),rgba(12,12,14,0.94))] p-5 shadow-[0_18px_60px_-42px_rgba(168,85,247,0.9)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-syne text-base font-extrabold text-text-primary">
            Operação do acompanhamento
          </p>
          <p className="mt-1 text-xs text-text-muted">
            O que está ativo entre você, o plano e o especialista.
          </p>
        </div>
        <span className="rounded-full bg-brand-primary px-2.5 py-1 font-syne text-[10px] font-bold uppercase tracking-[0.12em] text-app-bg">
          Master
        </span>
      </div>

      <div className="mt-4 divide-y divide-white/10">
        <StatusLine
          icon={ClipboardCheck}
          label="Próxima revisão"
          value={reviewLabel(ctx)}
          helper={ctx.lastActivity.label ?? 'Primeira revisão será registrada aqui.'}
        />
        <StatusLine
          icon={CalendarClock}
          label="Consulta do mês"
          value={`${ctx.consultationsAvailable}/1 disponível`}
          helper={appointmentLabel(ctx)}
        />
        <StatusLine
          icon={FileText}
          label="Plano conectado"
          value={plan?.title ?? 'Plano em preparação'}
          helper={plan?.valid_from ? `Desde ${formatDateLong(plan.valid_from)}` : 'Seu especialista conecta o plano quando finalizar.'}
        />
        <StatusLine
          icon={ShieldCheck}
          label="Acompanhamento"
          value="Prioridade humana"
          helper="Chat, agenda e troca de especialista com controle do paciente."
        />
      </div>
    </div>
  )
}

function SpecialistActionsPanel({ ctx }: { ctx: SpecialistContext }) {
  const chat = specialistChatTarget(ctx)

  return (
    <div className="rounded-cardLg border border-white/10 bg-[var(--color-bg2)]/70 p-5">
      <p className="font-syne text-base font-extrabold text-text-primary">Ações rápidas</p>
      <p className="mt-1 text-xs text-text-muted">
        Caminhos diretos para resolver o que normalmente vira atrito.
      </p>

      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <a
          href={chat.href}
          target={chat.external ? '_blank' : undefined}
          rel={chat.external ? 'noopener noreferrer' : undefined}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-card bg-purple-500 px-4 font-syne text-xs font-bold text-app-bg transition-opacity hover:opacity-90"
        >
          <MessageCircle size={15} /> Falar agora
        </a>
        <Link
          href="/agendar"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-card border border-white/10 bg-white/5 px-4 font-syne text-xs font-bold text-text-primary transition-colors hover:border-purple-300/30"
        >
          <CalendarClock size={15} /> Agendar
        </Link>
        <Link
          href="/conta/trocar-especialista"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-card border border-white/10 bg-white/5 px-4 font-syne text-xs font-bold text-text-primary transition-colors hover:border-purple-300/30"
        >
          <UserRoundSearch size={15} /> Trocar
        </Link>
        <Link
          href="#planos"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-card border border-brand-primary/30 bg-brand-primary/10 px-4 font-syne text-xs font-bold text-brand-primary transition-colors hover:bg-brand-primary/15"
        >
          <Crown size={15} /> Benefícios
        </Link>
      </div>
    </div>
  )
}

function ActivePlanSummary({
  plan,
  tier,
}: {
  plan: PlanSummary
  tier: Tier
}) {
  const label = tier === 'pro' ? 'Pro' : tier === 'master' ? 'Master' : 'Free'

  return (
    <div className="rounded-cardLg border border-brand-orange/25 bg-[linear-gradient(135deg,rgba(245,158,11,0.14),rgba(12,12,14,0.94))] p-6">
      <div className="flex items-start gap-4">
        <div className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-2xl border border-brand-orange/30 bg-brand-orange/15 text-brand-orange">
          <FileText size={22} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-syne text-xl font-extrabold text-text-primary">
            {plan.title ?? 'Plano alimentar ativo'}
          </p>
          <p className="mt-1 text-sm text-text-muted">
            {plan.valid_from ? `Vigente desde ${formatDateLong(plan.valid_from)}` : 'Vigência em preparação'}
          </p>
        </div>
        <span className="rounded-full bg-brand-orange px-3 py-1 font-syne text-[10px] font-bold uppercase tracking-[0.12em] text-app-bg">
          {label}
        </span>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <Link
          href="/meu-plano"
          className="inline-flex h-11 flex-1 min-w-[170px] items-center justify-center gap-2 rounded-card bg-brand-orange px-4 font-syne text-xs font-bold text-app-bg transition-opacity hover:opacity-90"
        >
          <FileText size={15} /> Ver plano completo
        </Link>
        <a
          href="/api/plan/export"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-card border border-white/10 bg-white/5 px-4 font-syne text-xs font-bold text-text-primary transition-colors hover:border-white/20"
        >
          <Download size={15} /> Baixar
        </a>
      </div>
    </div>
  )
}

function NoPlanYetCard({ tier }: { tier: Tier }) {
  return (
    <div className="rounded-cardLg border border-white/10 bg-[var(--color-bg2)]/70 p-6">
      <div className="grid h-12 w-12 place-items-center rounded-2xl border border-brand-primary/25 bg-brand-primary/10 text-brand-primary">
        <ClipboardCheck size={22} />
      </div>
      <p className="mt-4 font-syne text-xl font-extrabold text-text-primary">
        Seu plano ainda está em preparação
      </p>
      <p className="mt-2 text-sm text-text-muted">
        No {tier === 'free' ? 'Free' : 'Pro'}, você acompanha tudo por aqui. No Master, o especialista entra junto com revisão, consulta e troca guiada.
      </p>
      <Link
        href="/meu-plano"
        className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-card border border-white/10 bg-white/5 px-4 font-syne text-xs font-bold text-text-primary transition-colors hover:border-white/20"
      >
        <FileText size={15} /> Ir para meu plano
      </Link>
    </div>
  )
}

function MasterUpgradeCard() {
  return (
    <div className="rounded-cardLg border border-purple-400/30 bg-[linear-gradient(135deg,rgba(168,85,247,0.18),rgba(12,12,14,0.94)_55%,rgba(204,255,51,0.08))] p-6">
      <p className="inline-flex items-center gap-2 rounded-full bg-purple-400/10 px-3 py-1 font-syne text-[10px] font-bold uppercase tracking-[0.16em] text-purple-200">
        <Crown size={12} /> Master
      </p>
      <p className="mt-4 font-syne text-2xl font-extrabold text-text-primary">
        Especialista dedicado no mesmo lugar do plano
      </p>
      <p className="mt-2 text-sm text-text-muted">
        Libera escolha de especialista, consulta mensal, chat prioritário, revisão do plano e histórico de acompanhamento.
      </p>
      <div className="mt-5 divide-y divide-white/10">
        <MiniCheck text="Escolha ou troque o especialista quando fizer sentido." />
        <MiniCheck text="Acompanhe revisão, consulta e plano conectado." />
        <MiniCheck text="Use chat e agenda sem cair em páginas quebradas." />
      </div>
      <Link
        href="/plano-profissional?upgrade=master#checkout"
        className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-card bg-purple-500 px-4 font-syne text-xs font-bold text-app-bg transition-opacity hover:opacity-90"
      >
        Ver Master <ArrowRight size={15} />
      </Link>
    </div>
  )
}

function MasterMissingCard() {
  return (
    <div className="rounded-cardLg border border-purple-400/25 bg-[var(--color-bg2)]/70 p-6">
      <p className="font-syne text-xl font-extrabold text-text-primary">
        Falta só escolher quem acompanha você
      </p>
      <p className="mt-2 text-sm text-text-muted">
        Depois da escolha, esta área mostra revisão, consulta do mês, plano conectado, chat, agenda e troca de especialista.
      </p>
      <div className="mt-5 divide-y divide-white/10">
        <MiniCheck text="Foto, nome e especialidades do profissional." />
        <MiniCheck text="Atalhos para chat, agenda e troca." />
        <MiniCheck text="Status claro do seu acompanhamento Master." />
      </div>
    </div>
  )
}

function StatusLine({
  icon: Icon,
  label,
  value,
  helper,
}: {
  icon: LucideIcon
  label: string
  value: string
  helper: string
}) {
  return (
    <div className="flex gap-3 py-3 first:pt-0 last:pb-0">
      <span className="mt-0.5 grid h-8 w-8 flex-shrink-0 place-items-center rounded-full bg-purple-400/10 text-purple-200">
        <Icon size={15} />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-text-muted">
          {label}
        </p>
        <p className="mt-0.5 font-syne text-sm font-extrabold text-text-primary">
          {value}
        </p>
        <p className="mt-1 text-xs text-text-muted">
          {helper}
        </p>
      </div>
    </div>
  )
}

function MiniCheck({ text }: { text: string }) {
  return (
    <div className="flex gap-3 py-3 first:pt-0 last:pb-0">
      <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0 text-brand-primary" />
      <p className="text-sm text-text-muted">{text}</p>
    </div>
  )
}

function reviewLabel(ctx: SpecialistContext): string {
  if (ctx.daysUntilNextReview === null) return 'Aguardando primeira revisão'
  if (ctx.daysUntilNextReview <= 0) return 'Revisão pendente'
  if (ctx.daysUntilNextReview === 1) return 'Em 1 dia'
  return `Em ${ctx.daysUntilNextReview} dias`
}

function appointmentLabel(ctx: SpecialistContext): string {
  if (!ctx.nextAppointment) return 'Nenhuma consulta marcada agora.'
  return `${formatDateShort(ctx.nextAppointment.date)} às ${ctx.nextAppointment.time.slice(0, 5)}`
}

function specialistChatTarget(ctx: SpecialistContext): { href: string; external: boolean } {
  const phone = (ctx.doctor.phone ?? '').replace(/\D/g, '')
  if (phone.length < 10) return { href: '/suporte', external: false }
  const intl = phone.startsWith('55') ? phone : `55${phone}`
  const text = encodeURIComponent(
    `Olá ${ctx.doctor.name.split(' ')[0]}! Sou seu paciente Master no Apexy.`,
  )
  return { href: `https://wa.me/${intl}?text=${text}`, external: true }
}

function formatDateShort(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Data a confirmar'
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
  }).format(date)
}

function formatDateLong(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'data a confirmar'
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date)
}
*/
