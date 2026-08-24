import { PrimaryPanel } from './primary-panel'

interface DayCell {
  date: string
  adherencePct: number
  isToday: boolean
}

interface Props {
  days: DayCell[]
  weightDeltaWeek: number | null
}

function dotColor(pct: number): string {
  if (pct === 0) return 'var(--color-faint)'
  if (pct < 50) return 'rgb(245 135 74 / 0.7)' // brand orange
  if (pct < 80) return 'rgb(var(--color-primary-rgb) / 0.45)'
  return 'rgb(var(--color-primary-rgb) / 0.95)'
}

function formatDelta(d: number | null): { label: string; tone: 'down' | 'up' | 'flat' } {
  if (d === null) return { label: '—', tone: 'flat' }
  const abs = Math.abs(d)
  if (abs < 0.05) return { label: 'estável', tone: 'flat' }
  return { label: `${d > 0 ? '+' : '−'}${abs.toFixed(1)}kg`, tone: d > 0 ? 'up' : 'down' }
}

const DOW_LABELS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

export function MiniWeekStripPanel({ days, weightDeltaWeek }: Props) {
  const delta = formatDelta(weightDeltaWeek)

  return (
    <PrimaryPanel className="!p-4">
      <header className="mb-3 flex items-center justify-between">
        <p className="font-syne text-sm font-bold text-text-primary">Sua semana</p>
        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-text-muted">
          7 DIAS
        </span>
      </header>

      <div className="flex items-center gap-3">
        {/* Strip de 7 bolinhas */}
        <div className="flex flex-1 items-end justify-between gap-1.5">
          {days.map((d) => {
            const dow = new Date(d.date + 'T12:00:00').getDay()
            const label = DOW_LABELS[dow]
            return (
              <div key={d.date} className="flex flex-col items-center gap-1.5">
                <div
                  className="rounded-full transition-transform"
                  style={{
                    width: d.isToday ? 16 : 12,
                    height: d.isToday ? 16 : 12,
                    background: dotColor(d.adherencePct),
                    boxShadow: d.isToday
                      ? '0 0 0 2px rgb(var(--color-primary-rgb) / 0.4)'
                      : 'none',
                  }}
                  aria-label={`${label}: ${Math.round(d.adherencePct)}% de adesão`}
                />
                <span className="text-[10px] text-text-faint">{label}</span>
              </div>
            )
          })}
        </div>

        {/* Delta de peso */}
        <div className="flex flex-col items-end pl-3 border-l border-[var(--color-hairline)]">
          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-text-muted">
            PESO
          </span>
          <span
            className={`mt-1 font-syne text-base font-bold ${
              delta.tone === 'down'
                ? 'text-brand-primary'
                : delta.tone === 'up'
                  ? 'text-[rgb(245_135_74)]'
                  : 'text-text-muted'
            }`}
          >
            {delta.label}
          </span>
          <span className="text-[10px] text-text-faint">7 dias</span>
        </div>
      </div>
    </PrimaryPanel>
  )
}
