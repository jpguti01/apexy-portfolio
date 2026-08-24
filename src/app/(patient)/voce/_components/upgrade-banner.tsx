import Link from 'next/link'
import { Lock, ChevronRight, Crown } from 'lucide-react'
import type { Tier } from '../_lib/stats'

interface Props {
  tier: Tier
}

export function UpgradeBanner({ tier }: Props) {
  if (tier === 'master') {
    // Plano máximo — não exibe upsell
    return null
  }

  const isPro = tier === 'pro'

  const features = isPro
    ? [
        'Acompanhamento individual com especialista presencial',
        'Histórico de revisões do seu plano',
        'Chat Apex IA ilimitado',
      ]
    : [
        'Plano de treino & dieta personalizado por especialista',
        'Análise de progresso e ajustes profissionais',
        'Suporte prioritário no chat Apex',
      ]

  const targetTier = isPro ? 'Master' : 'Pro'
  const targetTierUpgradeParam = isPro ? 'master' : 'pro'
  const accent = isPro ? '#a855f7' : '#f97316'

  return (
    <div
      className="relative overflow-hidden rounded-2xl p-5 border"
      style={{
        background: isPro
          ? 'radial-gradient(ellipse at 110% -10%, rgba(168,85,247,0.20), transparent 55%), linear-gradient(180deg, rgba(168,85,247,0.06), rgba(0,0,0,0))'
          : 'radial-gradient(ellipse at 110% -10%, rgba(249,115,22,0.22), transparent 55%), linear-gradient(180deg, rgba(249,115,22,0.05), rgba(0,0,0,0))',
        borderColor: `${accent}33`,
      }}
    >
      <div className="relative z-10">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
          style={{ background: `${accent}20`, border: `1px solid ${accent}40` }}>
          {isPro ? <Crown size={18} style={{ color: accent }} /> : <Lock size={16} style={{ color: accent }} />}
        </div>
        <h3 className="font-syne text-xl font-extrabold text-text-primary leading-tight mb-1.5">
          {isPro ? 'Atinja o próximo nível.' : 'Libere todo o seu potencial.'}
        </h3>
        <p className="text-[13px] text-text-muted leading-relaxed mb-4">
          {isPro
            ? `Faça upgrade para ${targetTier} e tenha acompanhamento humano dedicado.`
            : `Faça upgrade para ${targetTier} e desbloqueie planos personalizados, métricas avançadas e mais.`}
        </p>

        <ul className="space-y-1.5 mb-5">
          {features.map(f => (
            <li key={f} className="flex items-start gap-2 text-[12px] text-text-primary/75">
              <span className="mt-1 w-1 h-1 rounded-full flex-shrink-0" style={{ background: accent }} />
              {f}
            </li>
          ))}
        </ul>

        <Link
          href={`/plano-profissional?upgrade=${targetTierUpgradeParam}`}
          className="inline-flex w-full items-center justify-center gap-2 py-3 rounded-xl text-app-bg font-syne font-bold text-sm transition-transform active:scale-[0.98]"
          style={{
            background: `linear-gradient(90deg, ${accent}, ${isPro ? '#7c3aed' : '#ea580c'})`,
          }}
        >
          Fazer upgrade para {targetTier}
          <ChevronRight size={16} />
        </Link>
      </div>
    </div>
  )
}
