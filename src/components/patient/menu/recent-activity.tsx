'use client'

import { motion } from 'framer-motion'
import {
  ClipboardCheck,
  Droplets,
  Dumbbell,
  Trophy,
  UtensilsCrossed,
} from 'lucide-react'
import type { ActivityKind, RecentActivity } from '@/lib/menu/recent-activity'

const ICONS = {
  checkin: ClipboardCheck,
  workout: Dumbbell,
  meal: UtensilsCrossed,
  hydration: Droplets,
  achievement: Trophy,
} as const

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diffMs / 60_000)
  if (m < 1) return 'agora'
  if (m < 60) return `${m}min atrás`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h atrás`
  const d = Math.floor(h / 24)
  return `${d}d atrás`
}

export function RecentActivityList({ items }: { items: RecentActivity[] }) {
  if (items.length === 0) {
    return (
      <section className="space-y-3">
        <h2 className="font-syne text-lg font-bold text-text-primary">Atividade recente</h2>
        <div className="apex-card p-6 text-center">
          <p className="text-sm text-text-muted">Sem atividade nos últimos 7 dias.</p>
          <p className="mt-1 text-[11px] text-text-muted/70">
            Faça seu check-in ou complete uma refeição para começar.
          </p>
        </div>
      </section>
    )
  }

  return (
    <section className="space-y-3">
      <h2 className="font-syne text-lg font-bold text-text-primary">Atividade recente</h2>
      <ul className="apex-card divide-y divide-white/[0.055] overflow-hidden p-0">
        {items.map((item, i) => {
          const Icon = ICONS[item.kind as ActivityKind]
          return (
            <motion.li
              key={item.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: i * 0.035, ease: [0.32, 0.72, 0, 1] }}
              className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-[var(--material-card)]"
            >
              <div className="apex-icon-tile h-9 w-9 flex-shrink-0">
                <Icon size={16} className="text-brand-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-syne text-sm font-bold text-text-primary">{item.title}</p>
                {item.description && (
                  <p className="truncate text-[11px] text-text-muted">{item.description}</p>
                )}
              </div>
              <span className="flex-shrink-0 text-[10px] text-text-muted numeric">
                {timeAgo(item.timestamp)}
              </span>
            </motion.li>
          )
        })}
      </ul>
    </section>
  )
}
