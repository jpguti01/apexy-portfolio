import Link from 'next/link'
import { ArrowRight, Crown, Sparkles, type LucideIcon } from 'lucide-react'
import { formatSubscriptionPrice, resolveSubscriptionPrice } from '@/lib/pricing/catalog'

type Tier = 'free' | 'pro' | 'master'

interface DeltaContent {
  nextTier: Exclude<Tier, 'free'>
  title: string
  subtitle: string
  icon: LucideIcon
  rgb: string
  newPerks: string[]
  cta: string
}

const DELTA: Record<'free' | 'pro', DeltaContent> = {
  free: {
    nextTier: 'pro',
    title: 'Subindo pra Pro, você desbloqueia',
    subtitle: 'Acompanhamento profissional contínuo.',
    icon: Sparkles,
    rgb: 'var(--color-primary-rgb)',
    newPerks: [
      'Plano alimentar montado por especialista',
      'Plano de treino personalizado',
      'Acompanhamento de composição corporal',
      'Apex IA com uso ampliado',
      'Suporte prioritário',
    ],
    cta: 'Conhecer o Pro',
  },
  pro: {
    nextTier: 'master',
    title: 'Subindo pra Master, você ganha',
    subtitle: 'Atendimento humano direto e consultas mensais.',
    icon: Crown,
    rgb: '168 85 247',
    newPerks: [
      'Especialista dedicado (você escolhe)',
      'Consulta mensal incluída',
      'Histórico de revisões do plano',
      'Plano alimentar revisado mensalmente',
      'Apex IA ilimitado',
    ],
    cta: 'Conhecer o Master',
  },
}

export function UpgradeDeltaCard({
  currentTier,
  country = null,
  locale = 'pt-BR',
}: {
  currentTier: Tier
  country?: string | null
  locale?: string
}) {
  if (currentTier === 'master') return null
  const delta = DELTA[currentTier]
  const Icon = delta.icon
  const price = resolveSubscriptionPrice({
    audience: 'patient',
    tier: delta.nextTier,
    period: 'monthly',
    country,
  })

  return (
    <div
      className="rounded-cardLg border p-6 relative overflow-hidden"
      style={{
        borderColor: `rgb(${delta.rgb} / 0.3)`,
        background: `linear-gradient(135deg, rgb(${delta.rgb} / 0.08), transparent 70%), var(--color-bg2)`,
      }}
    >
      <div
        className="absolute -top-12 -right-12 w-40 h-40 rounded-full blur-3xl pointer-events-none"
        style={{ background: `rgb(${delta.rgb} / 0.15)` }}
      />

      <div className="flex items-start gap-4 relative">
        <span
          className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0"
          style={{
            background: `linear-gradient(135deg, rgb(${delta.rgb} / 0.22), rgb(${delta.rgb} / 0.08))`,
            border: `1px solid rgb(${delta.rgb} / 0.4)`,
            color: `rgb(${delta.rgb})`,
          }}
        >
          <Icon size={20} strokeWidth={1.85} />
        </span>
        <div className="flex-1 min-w-0">
          <h2 className="font-syne text-lg font-extrabold text-text-primary">{delta.title}</h2>
          <p className="text-xs text-text-muted mt-1">
            {delta.subtitle} {formatSubscriptionPrice(price, locale)}/mês.
          </p>
        </div>
      </div>

      <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2">
        {delta.newPerks.map((perk) => (
          <li key={perk} className="text-xs text-text-primary flex items-start gap-2">
            <span
              className="mt-1 w-1.5 h-1.5 rounded-full flex-shrink-0"
              style={{ background: `rgb(${delta.rgb})` }}
            />
            <span>{perk}</span>
          </li>
        ))}
      </ul>

      <Link
        href={`/plano-profissional?upgrade=${delta.nextTier}#checkout`}
        className="mt-6 inline-flex items-center gap-2 font-syne text-xs font-bold py-2.5 px-5 rounded-card transition-opacity hover:opacity-90"
        style={{ background: `rgb(${delta.rgb})`, color: 'var(--color-bg)' }}
      >
        {delta.cta} <ArrowRight size={14} />
      </Link>
    </div>
  )
}
