'use client'

import Link from 'next/link'
import { ArrowRight, ClipboardCheck, Droplets, Dumbbell } from 'lucide-react'
import { ApexyIconBadge } from '@/components/brand/apexy-icon-badge'
import { useUnits } from '@/lib/units/units-provider'

interface Props {
  checkin: {
    date: string
    weight_kg: number | null
    sleep_hours: number | null
    mood: number | null
    trained: boolean | null
    water_ml: number | null
  } | null
}

const MOOD_TOKEN: Record<number, string> = {
  1: 'BAIXO',
  2: 'BAIXO',
  3: 'OK',
  4: 'BOM',
  5: 'FORTE',
}

export function LastCheckinCard({ checkin }: Props) {
  const { formatWeight } = useUnits()

  if (!checkin) {
    return (
      <div className="apex-card relative isolate overflow-hidden p-4">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
          style={{ background: 'radial-gradient(circle at 15% 0%, rgb(var(--color-primary-rgb) / 0.1), transparent 36%)' }}
        />
        <div className="mb-3 flex items-center gap-2">
          <ApexyIconBadge icon={ClipboardCheck} tone="lime" size="sm" />
          <h3 className="font-syne text-sm font-bold text-text-primary">Último check-in</h3>
        </div>
        <p className="text-xs leading-relaxed text-text-muted">
          Registre peso, sono e humor para destravar comparações e leitura do Apex.
        </p>
        <Link
          href="/hoje#checkin"
          className="group mt-4 inline-flex w-full items-center justify-between rounded-input bg-brand-primary px-3 py-2 text-xs font-semibold text-on-primary"
        >
          Fazer check-in
          <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    )
  }

  const date = new Date(checkin.date + 'T12:00:00').toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
  })

  const cells = [
    { label: 'peso', value: checkin.weight_kg ? formatWeight(checkin.weight_kg) : '-' },
    { label: 'sono', value: checkin.sleep_hours != null ? `${checkin.sleep_hours} h` : '-' },
    { label: 'humor', value: checkin.mood ? MOOD_TOKEN[checkin.mood] ?? 'OK' : '-' },
    { label: 'treino', value: checkin.trained ? 'sim' : '-' },
    { label: 'água', value: (checkin.water_ml ?? 0) > 0 ? `${checkin.water_ml}ml` : '-' },
  ]

  return (
    <div className="apex-card p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ApexyIconBadge icon={ClipboardCheck} tone="lime" size="xs" active />
          <h3 className="font-syne text-sm font-bold text-text-primary">Último check-in</h3>
        </div>
        <span className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] text-text-faint">{date}</span>
      </div>
      <div className="grid grid-cols-2 gap-2 text-center">
        {cells.map((cell) => (
          <div key={cell.label} className="rounded-input border border-white/[0.06] bg-white/[0.025] px-2 py-2">
            <div className="flex items-center justify-center gap-1 truncate font-syne text-base font-extrabold text-text-primary">
              {cell.label === 'treino' && cell.value !== '-' && <Dumbbell size={12} className="text-brand-primary" />}
              {cell.label === 'água' && cell.value !== '-' && <Droplets size={12} className="text-brand-primary" />}
              {cell.value}
            </div>
            <div className="text-[10px] text-text-muted">{cell.label}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
