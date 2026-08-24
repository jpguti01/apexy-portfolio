import Link from 'next/link'
import { Activity, ArrowDown, ArrowRight, ArrowUp } from 'lucide-react'
import type { ReactNode } from 'react'
import type { BodyCompositionInsight } from '@/lib/menu/insights'
import { BodyMeasurementsButton } from './body-measurements-modal'

interface Props {
  data: BodyCompositionInsight | null
}

function deltaBadge(delta: number | null, lowerIsBetter = true) {
  if (delta == null || Math.abs(delta) < 0.05) return null
  const isImprovement = lowerIsBetter ? delta < 0 : delta > 0
  const Arrow = delta < 0 ? ArrowDown : ArrowUp
  const tone = isImprovement
    ? 'border-brand-primary/20 bg-brand-primary/[0.08] text-brand-primary'
    : 'border-brand-orange/20 bg-brand-orange/[0.08] text-brand-orange'

  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold numeric ${tone}`}>
      <Arrow size={9} strokeWidth={2.5} />
      {Math.abs(delta).toFixed(1)}
    </span>
  )
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffD = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  if (diffD === 0) return 'Hoje'
  if (diffD === 1) return 'Ontem'
  if (diffD < 30) return `Há ${diffD} dias`
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
}

export function BodyCompositionCard({ data }: Props) {
  const hasMetrics = !!data && [data.bodyFatPct, data.muscleMassKg, data.visceralFatLevel].some((value) => value != null)

  return (
    <section className="apex-card space-y-4 p-5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="apex-icon-tile">
            <Activity size={18} className="text-brand-primary" />
          </div>
          <div>
            <p className="label-caps text-text-muted">Composição corporal</p>
            <p className="text-[11.5px] text-text-muted">
              {data ? formatDate(data.recordedAt) : 'Sem medidas registradas'}
            </p>
          </div>
        </div>
        <Link
          href="/progresso"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-border)] text-text-muted transition-colors hover:border-brand-primary/30 hover:text-brand-primary"
          aria-label="Ver progresso de composição"
        >
          <ArrowRight size={15} />
        </Link>
      </div>

      {hasMetrics && data ? (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2.5">
            <CompMetric
              label="Gordura"
              value={data.bodyFatPct}
              unit="%"
              delta={deltaBadge(data.deltas.bodyFatPct, true)}
            />
            <CompMetric
              label="Massa"
              value={data.muscleMassKg}
              unit="kg"
              delta={deltaBadge(data.deltas.muscleMassKg, false)}
            />
            <CompMetric
              label="Visceral"
              value={data.visceralFatLevel}
              unit=""
              delta={deltaBadge(data.deltas.visceralFatLevel, true)}
            />
          </div>
          <BodyMeasurementsButton label="Atualizar medidas" variant="secondary" />
        </div>
      ) : (
        <div className="rounded-2xl border border-brand-primary/20 bg-brand-primary/[0.055] p-4 text-center">
          <p className="font-syne text-base font-extrabold text-text-primary">
            Atualize suas medidas
          </p>
          <p className="mx-auto mt-1 max-w-[34ch] text-xs leading-relaxed text-text-muted">
            Peso, gordura e massa magra deixam o progresso mais claro para você e seu especialista.
          </p>
          <BodyMeasurementsButton label="Adicionar medidas" variant="primary" />
        </div>
      )}
    </section>
  )
}

function CompMetric({
  label,
  value,
  unit,
  delta,
}: {
  label: string
  value: number | null
  unit: string
  delta: ReactNode
}) {
  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--material-card)] p-3 text-center">
      <p className="text-[10px] uppercase tracking-[0.1em] text-text-muted">{label}</p>
      <p className="mt-1 font-syne text-lg font-extrabold leading-none text-text-primary numeric">
        {value != null ? `${value}${unit}` : '-'}
      </p>
      <div className="mt-2 flex h-5 items-center justify-center">{delta}</div>
    </div>
  )
}
