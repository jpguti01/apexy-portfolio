import Link from 'next/link'
import { Sparkles } from 'lucide-react'
import type { FoodLogTier } from '@/lib/food-log/limits'

export function UpgradePaywall({ tier, quota }: { tier: FoodLogTier; quota: number }) {
  const isFree = tier === 'free'
  return (
    <div className="px-5 py-12 text-center">
      <div className="mx-auto w-16 h-16 rounded-2xl bg-amber-400/15 flex items-center justify-center mb-5">
        <Sparkles size={28} className="text-amber-300" />
      </div>
      <h2 className="font-syne text-xl font-extrabold text-text-primary">
        Você usou suas {quota} {quota === 1 ? 'foto' : 'fotos'} de hoje
      </h2>
      <p className="mt-3 text-sm text-text-muted max-w-sm mx-auto">
        {isFree
          ? 'Vire Pro pra registrar até 10 refeições por dia com Apex.'
          : 'Volta amanhã ou faça upgrade pro Master pra 30 fotos diárias.'}
      </p>
      <Link
        href="/plano-profissional?from=food-log-limit"
        className="inline-block mt-6 px-6 py-3 rounded-2xl bg-brand-accent text-app-bg font-syne font-extrabold text-sm hover:opacity-90 transition-opacity"
      >
        {isFree ? 'Conhecer o Pro' : 'Conhecer o Master'}
      </Link>
    </div>
  )
}
