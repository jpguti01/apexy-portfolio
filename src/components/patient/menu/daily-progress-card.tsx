'use client'

import { ClipboardCheck, Droplets, Dumbbell, UtensilsCrossed } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useAccentRgb } from '@/hooks/use-accent-rgb'
import type { DailyProgress } from '@/lib/menu/types'

interface Props { progress: DailyProgress }

type RowKey = 'workoutPct' | 'mealsPct' | 'waterPct' | 'checkinPct'

const rows: { key: RowKey; icon: typeof Dumbbell }[] = [
  { key: 'workoutPct', icon: Dumbbell },
  { key: 'mealsPct', icon: UtensilsCrossed },
  { key: 'waterPct', icon: Droplets },
  { key: 'checkinPct', icon: ClipboardCheck },
]

export function DailyProgressCard({ progress }: Props) {
  const t = useTranslations('today')
  const accentRgb = useAccentRgb()
  const overall = Math.round(progress.overallPct * 100)
  const clampedOverall = Math.max(0, Math.min(100, overall))

  return (
    <div className="apex-card p-5">
      <div className="flex items-center justify-between gap-5">
        <div>
          <p className="font-syne text-[10px] uppercase tracking-[0.14em] text-text-muted">
            {t('daily_progress.label')}
          </p>
          <p className="numeric mt-1 font-syne text-[34px] font-extrabold leading-none text-text-primary">
            {clampedOverall}%
          </p>
          <p className="mt-1 text-[11px] text-text-muted">
            {t('daily_progress.subtitle')}
          </p>
        </div>
        <div
          className="grid h-[74px] w-[74px] flex-shrink-0 place-items-center rounded-full"
          style={{
            background: `conic-gradient(rgb(${accentRgb}) ${clampedOverall * 3.6}deg, rgba(255,255,255,0.07) 0deg)`,
          }}
          aria-hidden="true"
        >
          <div className="grid h-[58px] w-[58px] place-items-center rounded-full bg-app-bg">
            <span className="numeric font-syne text-sm font-bold text-text-primary">
              {clampedOverall}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2.5">
        {rows.map((row) => {
          const Icon = row.icon
          const pct = Math.max(0, Math.min(100, Math.round((progress[row.key] ?? 0) * 100)))
          return (
            <div key={row.key} className="rounded-[16px] border border-[var(--color-border)] bg-[var(--material-card)] p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <Icon size={14} className="flex-shrink-0 text-brand-primary" />
                  <span className="truncate text-[11px] text-text-muted">{t(`daily_progress.rows.${row.key}`)}</span>
                </div>
                <span className="numeric font-syne text-sm font-bold text-text-primary">{pct}%</span>
              </div>
              <div className="metric-rail mt-2 h-1.5 overflow-hidden rounded-full">
                <div
                  className="h-full rounded-full bg-brand-primary transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
