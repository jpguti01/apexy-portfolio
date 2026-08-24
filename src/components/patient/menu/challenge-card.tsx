'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import {
  Check,
  Droplets,
  Dumbbell,
  Flame,
  Heart,
  Moon,
  Trophy,
  UtensilsCrossed,
} from 'lucide-react'
import type { ChallengeIcon, UserChallenge } from '@/lib/challenges/queries'
import type { Scope } from '@/lib/challenges/period'
import { cn } from '@/lib/utils'

const ICONS: Record<ChallengeIcon, typeof Droplets> = {
  water: Droplets,
  utensils: UtensilsCrossed,
  dumbbell: Dumbbell,
  flame: Flame,
  heart: Heart,
  moon: Moon,
  trophy: Trophy,
}

const SCOPE_LABEL: Record<Scope, string> = {
  daily: 'Hoje',
  weekly: 'Semana',
  monthly: 'Mês',
}

const METRIC_LINK: Record<string, string> = {
  water_ml_today: '/hoje#hydration',
  meals_completed_today: '/meu-plano?tab=dieta',
  workouts_week: '/meu-plano?tab=treino',
  checkin_days_week: '/hoje#checkin',
  sleep_7h_days_week: '/hoje#checkin',
  hydration_days_month: '/hoje#hydration',
}

function formatProgress(metric: string, current: number, target: number): string {
  if (metric === 'water_ml_today') {
    return `${(current / 1000).toFixed(1)}L / ${(target / 1000).toFixed(1)}L`
  }
  const unit = metric === 'meals_completed_today'
    ? 'refeições'
    : metric === 'workouts_week'
      ? 'treinos'
      : 'dias'
  return `${Math.floor(current)} / ${Math.floor(target)} ${unit}`
}

export function ChallengeCard({ uc }: { uc: UserChallenge }) {
  const c = uc.challenge
  const Icon = ICONS[c.icon]
  const pct = Math.max(0, Math.min(100, Math.round(uc.progress * 100)))
  const link = METRIC_LINK[c.metric] ?? '/hoje'

  return (
    <motion.article
      layout
      whileTap={{ scale: 0.985 }}
      className={cn(
        'min-w-[274px] max-w-[274px] snap-start rounded-[22px] border p-4 shadow-card transition-colors',
        uc.completed
          ? 'border-brand-primary/25 bg-brand-primary/[0.06]'
          : 'border-[var(--color-border)] bg-[var(--material-control)]'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="apex-icon-tile">
          <Icon size={18} className="text-brand-primary" />
        </div>
        <div className="flex items-center gap-1.5">
          {uc.completed && (
            <span className="inline-flex items-center gap-1 rounded-full border border-brand-primary/25 bg-brand-primary/[0.08] px-2 py-1 font-syne text-[9px] font-bold uppercase tracking-[0.12em] text-brand-primary">
              <Check size={10} strokeWidth={2.5} /> Feito
            </span>
          )}
          <span className="rounded-full border border-[var(--color-border)] bg-[var(--material-control)] px-2 py-1 font-syne text-[9px] font-bold uppercase tracking-[0.12em] text-text-muted">
            {SCOPE_LABEL[c.scope]}
          </span>
        </div>
      </div>

      <div className="mt-4 min-h-[76px]">
        <p className="font-syne text-sm font-bold leading-tight text-text-primary">{c.title}</p>
        <p className="mt-1 text-[11px] leading-snug text-text-muted">{c.description}</p>
      </div>

      <div className="mt-3 space-y-1.5">
        <div className="flex justify-between text-[11px]">
          <span className="text-text-muted numeric">
            {formatProgress(c.metric, uc.current, c.target_value)}
          </span>
          <span className={cn('font-semibold numeric', uc.completed ? 'text-brand-primary' : 'text-text-muted')}>
            {pct}%
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-[var(--material-active)]">
          <motion.div
            className="h-full rounded-full bg-brand-primary"
            initial={false}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
          />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="font-syne text-[10px] font-bold text-text-muted">+{c.reward_xp} XP</span>

        {uc.completed ? (
          <Link
            href="/progresso?tab=conquistas"
            className="inline-flex items-center gap-1 rounded-full border border-brand-primary/25 bg-brand-primary/[0.08] px-3 py-1.5 font-syne text-[11px] font-bold text-brand-primary transition-colors hover:bg-brand-primary/[0.12]"
          >
            Conquistas
          </Link>
        ) : (
          <Link
            href={link}
            className="rounded-full bg-text-primary px-3 py-1.5 font-syne text-[11px] font-bold text-app-bg transition-opacity hover:opacity-90"
          >
            Continuar
          </Link>
        )}
      </div>
    </motion.article>
  )
}
