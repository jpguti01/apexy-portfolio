'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { useTranslations } from 'next-intl'
import {
  BarChart3,
  Dna,
  Droplets,
  Dumbbell,
  MessageCircle,
  UtensilsCrossed,
} from 'lucide-react'

const SHORTCUTS = [
  { label: 'Dieta', helper: 'Refeições do dia', href: '/meu-plano?tab=dieta', icon: UtensilsCrossed },
  { label: 'Treino', helper: 'Sessão de hoje', href: '/meu-plano?tab=treino', icon: Dumbbell },
  { label: 'Água', helper: 'Registrar ingestão', href: '/hoje#hydration', icon: Droplets },
  { label: 'Progresso', helper: 'Evolução completa', href: '/progresso', icon: BarChart3 },
  { label: 'Apex', helper: 'Perguntar agora', href: '/suporte', icon: MessageCircle },
] as const

export function QuickShortcuts() {
  const tHormone = useTranslations('hormone-care')
  const shortcuts = [
    ...SHORTCUTS,
    { label: tHormone('nav'), helper: tHormone('overview.safety'), href: '/hormonios', icon: Dna },
  ]
  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <h2 className="font-syne text-lg font-bold text-text-primary">Ações rápidas</h2>
        <span className="text-[11px] text-text-muted">Toque para continuar</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {shortcuts.map((s) => {
          const Icon = s.icon
          return (
            <motion.div key={s.href} whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
              <Link
                href={s.href}
                className="apex-card apex-card-interactive group flex min-h-[92px] flex-col justify-between p-4"
              >
                <div className="flex items-center justify-between">
                  <div className="apex-icon-tile h-9 w-9">
                    <Icon size={17} className="text-brand-primary" />
                  </div>
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-primary opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
                <div>
                  <p className="font-syne text-sm font-bold leading-tight text-text-primary">{s.label}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-text-muted">{s.helper}</p>
                </div>
              </Link>
            </motion.div>
          )
        })}
      </div>
    </section>
  )
}
