'use client'

import { useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { Check, Crown, Gift, Sparkles, Star, UsersRound, Zap, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ApexyIconBadge, apexyIconToneFromRgb } from '@/components/brand/apexy-icon-badge'
import {
  formatCheckoutPrice,
  formatSubscriptionPrice,
  resolveSubscriptionPrice,
} from '@/lib/pricing/catalog'

type PatientTier = 'free' | 'pro' | 'master'
type PlanKey = 'free' | 'pro' | 'master' | 'top'
type BillingPeriod = 'monthly' | 'yearly'

interface PlanData {
  tier: PlanKey
  billingTier?: Exclude<PatientTier, 'free'>
  title: string
  tagline: string
  icon: LucideIcon
  rgb: string
  description: string
  priceLabel?: string
  badge?: string
  features: string[]
  ctaLabel?: string
  href?: string
}

const PLANS: PlanData[] = [
  {
    tier: 'free',
    title: 'Free',
    tagline: 'Base inicial por IA',
    icon: Zap,
    rgb: '212 245 106',
    description: 'O essencial para criar hábito, receber uma base personalizada e entender sua rotina sem custo.',
    features: [
      'Onboarding escolhe 1 dieta base para você',
      'Onboarding escolhe 1 treino base para você',
      'Check-in diário, água e progresso conectados',
      'Chat Apex IA limitado',
      'Receitas ficam como dicas culinárias no catálogo',
    ],
  },
  {
    tier: 'pro',
    billingTier: 'pro',
    title: 'Pro',
    tagline: '1 especialista',
    icon: Sparkles,
    rgb: '245 135 74',
    description: 'Acompanhamento humano com um especialista escolhido por você e revisões periódicas.',
    badge: 'Mais escolhido',
    features: [
      'Tudo do Free',
      '1 especialista dedicado na área escolhida',
      'Plano principal montado por especialista',
      'Ajustes periódicos com seu especialista',
      'Chat, agenda e revisões conectados',
      'Chat Apex IA com uso ampliado',
      'Suporte prioritário',
    ],
  },
  {
    tier: 'master',
    billingTier: 'master',
    title: 'Master Duo',
    tagline: '2 especialistas',
    icon: Crown,
    rgb: '168 85 247',
    description: 'Nutricionista + personal integrados no mesmo plano, com consultoria e revisão mensal.',
    features: [
      'Tudo do Pro',
      '2 especialistas dedicados',
      'Consulta mensal incluída',
      'Histórico de revisões do plano',
      'Plano revisado mensalmente',
      'Chat Apex IA ilimitado',
      'Add-on para especialista Top quando quiser escalar',
    ],
  },
  {
    tier: 'top',
    title: 'Especialista Top',
    tagline: 'Add-on premium',
    icon: UsersRound,
    rgb: '212 175 95',
    description: 'Para contratar profissionais mais disputados ou adicionar outra especialidade ao seu time.',
    priceLabel: 'Sob consulta',
    badge: 'Escalável',
    features: [
      'Nutri, personal, médico, fisio ou psicólogo quando fizer sentido',
      'Preço exibido antes do checkout individual',
      'Mantém seu plano atual e adiciona o especialista',
      'Pagamento separado com split Apexy automático',
      'Ideal para objetivos complexos ou performance',
    ],
    ctaLabel: 'Ver especialistas Top',
    href: '/especialistas?rank=top',
  },
]

export function PatientPricingSection({
  currentTier,
  initialPeriod = 'monthly',
  initialUpgrade = null,
  country = null,
  locale = 'pt-BR',
}: {
  currentTier: PatientTier
  initialPeriod?: BillingPeriod
  initialUpgrade?: 'pro' | 'master' | null
  country?: string | null
  locale?: string
}) {
  const [period, setPeriod] = useState<BillingPeriod>(initialPeriod)

  const recommendedTier: PatientTier | null =
    initialUpgrade ?? (currentTier === 'free' ? 'pro' : currentTier === 'pro' ? 'master' : null)

  const masterMonthly = resolveSubscriptionPrice({
    audience: 'patient',
    tier: 'master',
    period: 'monthly',
    country,
  })
  const masterYearly = resolveSubscriptionPrice({
    audience: 'patient',
    tier: 'master',
    period: 'yearly',
    country,
  })
  const masterSavings = masterMonthly.amountCents * 12 - masterYearly.amountCents
  const masterMonthsFree = Math.max(0, Math.round(masterSavings / masterMonthly.amountCents))

  return (
    <div className="space-y-5">
      {period === 'yearly' && masterMonthsFree > 0 && (
        <div
          className="flex flex-wrap items-center gap-3 rounded-card border px-5 py-3"
          style={{
            borderColor: 'rgb(168 85 247 / 0.35)',
            background: 'linear-gradient(135deg, rgb(168 85 247 / 0.1), rgb(212 175 95 / 0.05))',
          }}
        >
          <ApexyIconBadge icon={Gift} tone="gold" size="sm" active />
          <div className="min-w-0 flex-1">
            <p className="font-syne text-sm font-extrabold text-text-primary">
              Plano anual: até {masterMonthsFree} meses grátis no Master Duo
            </p>
            <p className="mt-0.5 text-[11px] text-text-muted">
              Economize {formatSubscriptionPrice({ ...masterYearly, amountCents: masterSavings }, locale)} pagando{' '}
              {formatSubscriptionPrice(masterYearly, locale)} uma vez ao ano.
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-syne text-lg font-extrabold text-text-primary">Compare os planos</h2>
          <p className="mt-1 text-xs text-text-muted">
            Quatro caminhos: base IA, 1 especialista, dupla integrada ou especialista Top.
          </p>
        </div>
        <div className="inline-flex items-center gap-1 rounded-input border border-[var(--color-border)] bg-[var(--color-bg2)] p-1">
          <button
            type="button"
            onClick={() => setPeriod('monthly')}
            className={cn(
              'rounded-input px-4 py-1.5 text-xs font-bold transition-colors',
              period === 'monthly' ? 'bg-brand-primary text-on-primary' : 'text-text-muted hover:text-text-primary',
            )}
          >
            Mensal
          </button>
          <button
            type="button"
            onClick={() => setPeriod('yearly')}
            className={cn(
              'flex items-center gap-1.5 rounded-input px-4 py-1.5 text-xs font-bold transition-colors',
              period === 'yearly' ? 'bg-brand-primary text-on-primary' : 'text-text-muted hover:text-text-primary',
            )}
          >
            Anual
            <span className="rounded-full bg-brand-orange/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-brand-orange">
              -17%
            </span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {PLANS.map((plan) => (
          <PlanCard
            key={plan.tier}
            plan={plan}
            period={period}
            isCurrent={plan.tier === currentTier}
            isRecommended={plan.billingTier === recommendedTier && plan.billingTier !== currentTier}
            currentTier={currentTier}
            country={country}
            locale={locale}
          />
        ))}
      </div>

      <p className="text-center text-xs text-text-muted">
        Pagamento via PIX, boleto ou cartão. Sem fidelidade: cancele quando quiser.
      </p>
    </div>
  )
}

function PlanCard({
  plan,
  period,
  isCurrent,
  isRecommended,
  currentTier,
  country,
  locale,
}: {
  plan: PlanData
  period: BillingPeriod
  isCurrent: boolean
  isRecommended: boolean
  currentTier: PatientTier
  country: string | null
  locale: string
}) {
  const Icon = plan.icon
  const priceMeta = plan.billingTier
    ? resolveSubscriptionPrice({
        audience: 'patient',
        tier: plan.billingTier,
        period,
        country,
      })
    : null
  const monthlyPrice = plan.billingTier
    ? resolveSubscriptionPrice({
        audience: 'patient',
        tier: plan.billingTier,
        period: 'monthly',
        country,
      })
    : null
  const yearlyPrice = plan.billingTier
    ? resolveSubscriptionPrice({
        audience: 'patient',
        tier: plan.billingTier,
        period: 'yearly',
        country,
      })
    : null
  const monthsFree =
    period === 'yearly' && monthlyPrice && yearlyPrice
      ? Math.max(0, Math.round((monthlyPrice.amountCents * 12 - yearlyPrice.amountCents) / monthlyPrice.amountCents))
      : 0
  const monthlyEquivalent =
    period === 'yearly' && yearlyPrice
      ? { ...yearlyPrice, amountCents: Math.round(yearlyPrice.amountCents / 12) }
      : null

  const tierOrder: Record<PatientTier, number> = { free: 0, pro: 1, master: 2 }
  const isUpgrade = !!plan.billingTier && tierOrder[plan.billingTier] > tierOrder[currentTier]
  const isDowngrade = !!plan.billingTier && tierOrder[plan.billingTier] < tierOrder[currentTier]
  const isBestValue = period === 'yearly' && plan.tier === 'master'
  const isPrimaryAction = !!plan.billingTier || !!plan.href

  const ctaHref = plan.href
    ?? (isUpgrade
      ? `/plano-profissional?upgrade=${plan.billingTier}&period=${period}#checkout`
      : isDowngrade
        ? '/suporte?topic=downgrade'
        : '#')

  const ctaLabel = isCurrent
    ? 'Você está aqui'
    : plan.ctaLabel
      ?? (isUpgrade ? `Assinar ${plan.title}` : 'Falar para alterar')

  const displayPriceLabel = plan.tier === 'free'
    ? 'Grátis'
    : priceMeta
      ? formatSubscriptionPrice(priceMeta, locale)
      : (plan.priceLabel ?? 'Incluído')
  const periodLabel = priceMeta ? (period === 'monthly' ? '/mês' : '/ano') : ''

  return (
    <div
      className={cn('relative flex flex-col rounded-cardLg border p-5 transition-all', isCurrent && 'ring-2 ring-offset-0')}
      style={{
        borderColor: isRecommended || isCurrent ? `rgb(${plan.rgb} / 0.45)` : 'var(--color-border)',
        background:
          isRecommended || isCurrent
            ? `linear-gradient(135deg, rgb(${plan.rgb} / 0.08), transparent 62%), var(--color-bg2)`
            : 'var(--color-bg2)',
        boxShadow: isRecommended || isCurrent ? `0 0 36px -18px rgb(${plan.rgb} / 0.52)` : undefined,
        '--tw-ring-color': `rgb(${plan.rgb} / 0.5)`,
      } as CSSProperties}
    >
      {isCurrent ? (
        <span
          className="absolute -top-2.5 left-5 rounded-full px-3 py-0.5 font-syne text-[9px] font-bold uppercase tracking-wider"
          style={{ background: `rgb(${plan.rgb})`, color: 'var(--color-bg)' }}
        >
          Plano atual
        </span>
      ) : isBestValue ? (
        <span className="absolute -top-2.5 left-5 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-300 to-purple-500 px-3 py-0.5 font-syne text-[9px] font-bold uppercase tracking-wider text-white">
          <Star className="size-3" fill="currentColor" /> Melhor valor
        </span>
      ) : plan.badge ? (
        <span
          className="absolute -top-2.5 left-5 rounded-full px-3 py-0.5 font-syne text-[9px] font-bold uppercase tracking-wider"
          style={{ background: `rgb(${plan.rgb})`, color: 'var(--color-bg)' }}
        >
          {plan.badge}
        </span>
      ) : null}

      <div className="mb-3 flex items-center gap-2.5">
        <ApexyIconBadge
          icon={Icon}
          rgb={plan.rgb}
          tone={apexyIconToneFromRgb(plan.rgb)}
          size="lg"
          active={isCurrent}
        />
        <div>
          <p className="font-syne text-lg font-extrabold leading-none text-text-primary">{plan.title}</p>
          <p className="mt-0.5 text-[11px] text-text-muted">{plan.tagline}</p>
        </div>
      </div>

      <div className="mb-1 flex items-baseline gap-1">
        <span className="font-syne text-3xl font-extrabold text-text-primary">{displayPriceLabel}</span>
        {periodLabel && <span className="text-xs text-text-muted">{periodLabel}</span>}
      </div>
      {monthlyEquivalent && (
        <p className="mb-1 text-[11px] text-text-muted">
          {formatSubscriptionPrice(monthlyEquivalent, locale)}/mês equivalente
        </p>
      )}
      {priceMeta && priceMeta.currency !== 'BRL' && (
        <p className="mb-2 text-[10px] text-text-muted">Checkout BR: {formatCheckoutPrice(priceMeta)}</p>
      )}
      {monthsFree > 0 && (
        <span
          className="mb-3 inline-flex items-center gap-1 self-start rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
          style={{
            background: `rgb(${plan.rgb} / 0.15)`,
            color: `rgb(${plan.rgb})`,
            border: `1px solid rgb(${plan.rgb} / 0.3)`,
          }}
        >
          {monthsFree} {monthsFree === 1 ? 'mês' : 'meses'} grátis
        </span>
      )}
      <p className="mb-5 text-xs text-text-muted">{plan.description}</p>

      <ul className="mb-6 flex-1 space-y-2">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2 text-xs text-text-muted">
            <Check size={12} style={{ color: `rgb(${plan.rgb})` }} className="mt-0.5 shrink-0" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      {isCurrent ? (
        <div
          className="w-full rounded-card border py-2.5 text-center font-syne text-xs font-bold"
          style={{
            borderColor: `rgb(${plan.rgb} / 0.3)`,
            color: `rgb(${plan.rgb})`,
            background: `rgb(${plan.rgb} / 0.08)`,
          }}
        >
          {ctaLabel}
        </div>
      ) : (
        <Link
          href={ctaHref}
          className="inline-flex w-full items-center justify-center rounded-card py-2.5 font-syne text-xs font-bold transition-opacity hover:opacity-90"
          style={{
            background: isPrimaryAction ? `rgb(${plan.rgb})` : 'var(--color-bg2)',
            color: isPrimaryAction ? 'var(--color-bg)' : 'var(--color-text-primary)',
            border: isPrimaryAction ? undefined : '1px solid var(--color-border-strong)',
          }}
        >
          {ctaLabel}
        </Link>
      )}
    </div>
  )
}
