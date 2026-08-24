'use client'

import Link from 'next/link'
import { Sparkles, ArrowRight } from 'lucide-react'

const COPY: Record<'meal_swap' | 'exercise_swap' | 'regenerate', { title: string; sub: string }> = {
  meal_swap: {
    title: 'Trocar refeições é Pro',
    sub: 'Faça upgrade pra customizar sua dieta com o Apex',
  },
  exercise_swap: {
    title: 'Trocar exercícios é Pro',
    sub: 'Faça upgrade pra customizar seu treino com o Apex',
  },
  regenerate: {
    title: 'Renovar o plano é Pro',
    sub: 'Faça upgrade pra gerar planos novos a cada 45 dias',
  },
}

export function UpgradeCta({ feature }: { feature: 'meal_swap' | 'exercise_swap' | 'regenerate' }) {
  const c = COPY[feature]
  return (
    <Link
      href="/conta/plano"
      className="block w-full p-4 rounded-2xl bg-gradient-to-br from-brand-accent/15 via-brand-accent/8 to-transparent border border-brand-accent/30 hover:border-brand-accent/50 transition-colors"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-brand-accent/20 flex items-center justify-center flex-shrink-0">
          <Sparkles size={18} className="text-brand-accent" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-syne font-bold text-sm text-text-primary leading-tight">{c.title}</p>
          <p className="text-xs text-text-muted leading-tight mt-0.5">{c.sub}</p>
        </div>
        <ArrowRight size={16} className="text-text-muted flex-shrink-0" />
      </div>
    </Link>
  )
}
