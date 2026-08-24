import type { WeekBar } from '../_lib/stats'

interface Props {
  data: WeekBar[]
}

export function ActivityChart({ data }: Props) {
  const max = Math.max(1, ...data.map((d) => d.workouts))
  const total = data.reduce((acc, d) => acc + d.workouts, 0)
  const hasChartData = total > 0
  const lastWeek = data[data.length - 1]
  const prevWeek = data[data.length - 2]
  const trend = prevWeek && lastWeek ? lastWeek.workouts - prevWeek.workouts : 0

  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--material-card)] p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="font-syne text-base font-bold text-text-primary">Últimas 12 semanas</p>
          <p className="mt-0.5 text-[11px] text-text-muted">{total} treinos no período</p>
        </div>
        {trend !== 0 && (
          <span
            className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
              trend > 0
                ? 'bg-brand-primary-soft-15 text-brand-primary'
                : 'bg-orange-500/15 text-orange-400'
            }`}
          >
            {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}
          </span>
        )}
      </div>

      <div className="relative mb-2 h-32 overflow-hidden rounded-2xl border border-white/[0.04] bg-black/15 px-3 pb-3 pt-4">
        <div aria-hidden="true" className="absolute inset-x-3 bottom-3 top-4">
          {[0, 1, 2, 3].map((line) => (
            <div
              key={line}
              className="absolute left-0 right-0 border-t border-dashed border-white/[0.07]"
              style={{ top: `${line * 33.333}%` }}
            />
          ))}
        </div>

        {!hasChartData && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-8 text-center">
            <p className="font-syne text-sm font-bold text-text-primary">
              Curva em formação
            </p>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-text-muted">
              Registre mais treinos para começar a ver sua curva de evolução.
            </p>
          </div>
        )}

        <div className="relative z-[1] flex h-full items-end gap-1.5">
          {data.map((bar, i) => {
            const heightPct = (bar.workouts / max) * 100
            const isLast = i === data.length - 1
            const active = bar.workouts > 0

            return (
              <div
                key={bar.weekStart}
                className="flex flex-1 flex-col items-center justify-end"
                title={`${bar.label}: ${bar.workouts} treinos`}
              >
                <div
                  className="w-full rounded-t-md transition-all"
                  style={{
                    height: active ? `${Math.max(18, heightPct)}%` : '6%',
                    background: active
                      ? isLast
                        ? 'linear-gradient(to top, var(--color-primary), var(--brand-teal))'
                        : 'linear-gradient(to top, rgba(212,245,106,0.28), rgba(212,245,106,0.72))'
                      : 'repeating-linear-gradient(135deg, rgba(255,255,255,0.08) 0 2px, transparent 2px 6px)',
                    boxShadow: active ? '0 0 18px rgba(212,245,106,0.18)' : 'none',
                    opacity: hasChartData ? 1 : 0.45,
                  }}
                />
              </div>
            )
          })}
        </div>
      </div>

      <div className="flex">
        {data.map((bar, i) => (
          <span key={bar.weekStart} className="flex-1 text-center text-[8px] text-text-muted/50">
            {i % 2 === 0 ? bar.label : ''}
          </span>
        ))}
      </div>
    </div>
  )
}
