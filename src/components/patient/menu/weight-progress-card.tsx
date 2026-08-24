import Link from 'next/link'
import {
  ArrowRight,
  Minus,
  Scale,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import type { WeightInsight } from '@/lib/menu/insights'
import { ApexInsight } from '@/components/patient/hoje/insights/apex-insight'
import { ApexQuickAskButton } from '@/components/patient/hoje/insights/apex-quick-ask-button'
import { ProfessionalWeightChart } from '@/components/patient/professional-weight-chart'

interface Props {
  data: WeightInsight
  insight?: string | null
}

export function WeightProgressCard({ data, insight }: Props) {
  const { currentKg, targetKg, deltaWeek, progressPct, daysToTarget, trend } = data
  const normalizedProgress = progressPct == null ? null : Math.max(0, Math.min(1, progressPct))
  const losingWeight = (deltaWeek ?? 0) < 0
  const isStable = deltaWeek == null || Math.abs(deltaWeek) < 0.05
  const TrendIcon = isStable ? Minus : losingWeight ? TrendingDown : TrendingUp
  const trendLabel =
    deltaWeek == null
      ? 'Sem medida anterior'
      : isStable
        ? 'Estável esta semana'
        : `${deltaWeek > 0 ? '+' : ''}${deltaWeek.toFixed(1)}kg na semana`

  return (
    <section className="apex-card space-y-5 p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="apex-icon-tile">
            <Scale size={18} className="text-brand-primary" />
          </div>
          <div>
            <p className="label-caps text-text-muted">Peso</p>
            <p className="font-syne text-[30px] font-extrabold leading-none text-text-primary numeric">
              {currentKg.toFixed(1)}
              <span className="ml-1 text-sm font-semibold text-text-muted">kg</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {targetKg != null && (
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--material-card)] px-3 py-2 text-right">
              <p className="flex items-center justify-end gap-1 text-[10px] text-text-muted">
                <Target size={11} /> Meta
              </p>
              <p className="font-syne text-sm font-bold text-text-primary numeric">
                {targetKg.toFixed(1)}kg
              </p>
            </div>
          )}
          <ApexQuickAskButton
            panel="weight"
            state={{ weightKg: currentKg, weightDeltaKg: deltaWeek ?? null }}
          />
        </div>
      </div>

      {targetKg != null && normalizedProgress != null && (
        <div className="metric-rail rounded-2xl p-3 text-[11px] text-text-muted">
          <div className="flex items-center justify-between">
            <span>Trajetória até a meta</span>
            <span className="numeric">{Math.round(normalizedProgress * 100)}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--material-active)]">
            <div
              className="h-full rounded-full bg-brand-primary transition-[width] duration-500"
              style={{ width: `${normalizedProgress * 100}%` }}
            />
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--material-card)] px-2.5 py-1 text-text-muted">
          <TrendIcon size={13} className={isStable ? 'text-text-muted' : 'text-brand-primary'} />
          {trendLabel}
        </span>
        {daysToTarget != null && daysToTarget > 0 && (
          <span className="rounded-full border border-[var(--color-border)] bg-[var(--material-card)] px-2.5 py-1 text-text-muted">
            {daysToTarget}d até a meta
          </span>
        )}
      </div>

      {trend.length > 1 && (
        <div className="min-w-0">
          <ProfessionalWeightChart
            data={trend}
            targetWeightKg={targetKg}
            variant="compact"
          />
        </div>
      )}

      <Link
        href="/progresso"
        className="inline-flex items-center gap-1 rounded-full border border-[var(--color-border)] px-3 py-1.5 font-syne text-[11.5px] font-semibold text-text-primary transition-colors hover:border-brand-primary/30 hover:text-brand-primary"
      >
        Ver progresso <ArrowRight size={12} />
      </Link>
      {insight && <ApexInsight content={insight} variant="default" className="mt-3" />}
    </section>
  )
}
