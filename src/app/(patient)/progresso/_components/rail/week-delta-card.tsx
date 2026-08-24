import { Activity, Droplets, Dumbbell, Scale } from 'lucide-react'
import { ApexyIconBadge } from '@/components/brand/apexy-icon-badge'

interface Props {
  weightDelta: number | null
  trainedDelta: number
  hydrationDelta: number | null
}

function formatDelta(delta: number | null, unit: string, decimals = 1) {
  if (delta === null) return 'sem leitura'
  const sign = delta > 0 ? '+' : ''
  return `${sign}${delta.toFixed(decimals)} ${unit}`
}

export function WeekDeltaCard({ weightDelta, trainedDelta, hydrationDelta }: Props) {
  const hasSignal = weightDelta !== null || trainedDelta !== 0 || hydrationDelta !== null
  const rows = [
    {
      label: 'Peso',
      value: formatDelta(weightDelta, 'kg'),
      Icon: Scale,
      tone: 'lime' as const,
      color:
        weightDelta && weightDelta < 0
          ? 'text-brand-primary'
          : weightDelta && weightDelta > 0
            ? 'text-brand-orange'
            : 'text-text-muted',
    },
    {
      label: 'Treinos',
      value: trainedDelta > 0 ? `+${trainedDelta}` : `${trainedDelta}`,
      Icon: Dumbbell,
      tone: 'lime' as const,
      color: trainedDelta > 0 ? 'text-brand-primary' : 'text-text-muted',
    },
    {
      label: 'Água',
      value: formatDelta(hydrationDelta, 'ml', 0),
      Icon: Droplets,
      tone: 'lime' as const,
      color:
        hydrationDelta && hydrationDelta > 0 ? 'text-brand-primary' : 'text-text-muted',
    },
  ]

  return (
    <div className="apex-card p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ApexyIconBadge icon={Activity} tone="lime" size="xs" active={hasSignal} />
          <h3 className="font-syne text-sm font-bold text-text-primary">vs. semana passada</h3>
        </div>
        {!hasSignal && (
          <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] font-bold text-text-muted">
            base inicial
          </span>
        )}
      </div>
      <ul className="space-y-2">
        {rows.map((row) => (
          <li
            key={row.label}
            className="flex items-center justify-between gap-3 rounded-input border border-white/[0.06] bg-white/[0.025] px-3 py-2"
          >
            <span className="flex items-center gap-2 text-xs text-text-muted">
              <ApexyIconBadge icon={row.Icon} tone={row.tone} size="xs" />
              {row.label}
            </span>
            <span className={`max-w-[45%] truncate text-right font-syne text-xs font-bold ${row.color}`}>{row.value}</span>
          </li>
        ))}
      </ul>
      {!hasSignal && (
        <p className="mt-3 text-[11px] leading-relaxed text-text-muted">
          Registre treino, peso e hidratação por alguns dias para ativar comparação real.
        </p>
      )}
    </div>
  )
}
