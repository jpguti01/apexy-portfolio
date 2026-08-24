import { ClipboardCheck, Clock, Droplets, Dumbbell, Flame, UtensilsCrossed } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { formatDuration, formatNumber } from '../_lib/stats'

interface Props {
  minutes: number
  workouts: number
  calories: number
  meals: number
  checkins?: number
  waterMl?: number
}

type StatCard = {
  icon: LucideIcon
  label: string
  value: string
  targetLabel: string
  progress: number
}

export function WeekStatsGrid({ minutes, workouts, calories, meals, checkins, waterMl }: Props) {
  const cards: StatCard[] = [
    {
      icon: Clock,
      label: 'Tempo treinado',
      value: minutes > 0 ? formatDuration(minutes) : '0min',
      targetLabel: `${formatDuration(minutes)} / 4h30`,
      progress: minutes / 270,
    },
    {
      icon: Flame,
      label: 'Calorias',
      value: calories > 0 ? formatNumber(calories) : '0',
      targetLabel: `${formatNumber(calories)} / ${formatNumber(1890)} kcal`,
      progress: calories / 1890,
    },
    {
      icon: Dumbbell,
      label: 'Treinos',
      value: String(workouts),
      targetLabel: `${workouts} / 6 na semana`,
      progress: workouts / 6,
    },
    {
      icon: UtensilsCrossed,
      label: 'Refeicoes',
      value: String(meals),
      targetLabel: `${meals} / 35 refeicoes`,
      progress: meals / 35,
    },
  ]

  if (typeof checkins === 'number') {
    cards.push({
      icon: ClipboardCheck,
      label: 'Check-ins',
      value: String(checkins),
      targetLabel: `${checkins} / 7 na semana`,
      progress: checkins / 7,
    })
  }

  if (typeof waterMl === 'number') {
    cards.push({
      icon: Droplets,
      label: 'Hidratacao',
      value: waterMl >= 1000 ? `${(waterMl / 1000).toFixed(1)}L` : `${waterMl}ml`,
      targetLabel: `${formatNumber(waterMl)} / 21.000 ml`,
      progress: waterMl / 21000,
    })
  }

  return (
    <div className="grid grid-cols-2 gap-2.5">
      {cards.map((card) => {
        const Icon = card.icon
        const pct = Math.min(100, Math.max(0, card.progress) * 100)

        return (
          <div
            key={card.label}
            className="rounded-2xl border border-[var(--color-border)] bg-[var(--material-card)] p-4"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-[10px] font-medium uppercase tracking-wider text-text-muted">
                {card.label}
              </p>
              <span className="flex h-7 w-7 items-center justify-center rounded-xl border border-brand-primary/15 bg-brand-primary/10 text-brand-primary">
                <Icon size={14} />
              </span>
            </div>
            <p className="numeric font-syne text-2xl font-extrabold leading-tight text-text-primary">
              {card.value}
            </p>
            <div className="mt-3">
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="truncate text-[10px] font-medium text-text-muted">
                  {card.targetLabel}
                </span>
                <span className="text-[10px] font-bold text-brand-primary">
                  {Math.round(pct)}%
                </span>
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand-primary to-brand-teal shadow-[0_0_12px_rgba(212,245,106,0.35)]"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
