import { Share2 } from 'lucide-react'
import { ymd, parseYmd } from '../_lib/stats'

interface Props {
  activeDates: string[]      // yyyy-mm-dd com atividade
  weeksStreak: number
  activitiesInStreak: number
  monthLabel?: string
}

const MONTHS_PT = [
  'janeiro','fevereiro','março','abril','maio','junho',
  'julho','agosto','setembro','outubro','novembro','dezembro',
]

const WEEKDAYS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']

function buildMonthGrid(year: number, month: number): Array<{ day: number; date: string; inMonth: boolean }> {
  // Segunda-feira como início (igual Strava — 'S T Q Q S S D')
  const first = new Date(year, month, 1)
  const last = new Date(year, month + 1, 0)
  const cells: Array<{ day: number; date: string; inMonth: boolean }> = []

  // Dia da semana de 1° do mês: 0 = domingo. Convertemos para "0 = segunda".
  const offset = (first.getDay() + 6) % 7

  // Padding com últimos dias do mês anterior
  for (let i = offset; i > 0; i--) {
    const d = new Date(year, month, 1 - i)
    cells.push({ day: d.getDate(), date: ymd(d), inMonth: false })
  }
  // Dias do mês
  for (let d = 1; d <= last.getDate(); d++) {
    const dt = new Date(year, month, d)
    cells.push({ day: d, date: ymd(dt), inMonth: true })
  }
  // Padding pra fechar a última semana
  while (cells.length % 7 !== 0) {
    const lastCell = cells[cells.length - 1]
    const next = parseYmd(lastCell.date)
    next.setDate(next.getDate() + 1)
    cells.push({ day: next.getDate(), date: ymd(next), inMonth: false })
  }
  return cells
}

export function StreakCalendar({
  activeDates,
  weeksStreak,
  activitiesInStreak,
  monthLabel,
}: Props) {
  const today = new Date()
  const year = today.getFullYear()
  const month = today.getMonth()
  const grid = buildMonthGrid(year, month)
  const activeSet = new Set(activeDates)
  const todayStr = ymd(today)
  const label = monthLabel ?? `${MONTHS_PT[month]} ${year}`

  return (
    <div className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <p className="font-syne text-base font-bold text-text-primary capitalize">{label}</p>
        <button
          className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-text-muted hover:text-text-primary px-2.5 py-1 rounded-full border border-[var(--color-border)] transition-colors"
          aria-label="Compartilhar"
        >
          <Share2 size={11} /> Compartilhar
        </button>
      </div>

      <div className="grid grid-cols-2 gap-x-6 mb-4">
        <div>
          <p className="text-[11px] text-text-muted">Sua sequência</p>
          <p className="font-syne text-xl font-extrabold text-text-primary numeric leading-tight">
            {weeksStreak} <span className="text-sm font-bold text-text-muted">{weeksStreak === 1 ? 'Semana' : 'Semanas'}</span>
          </p>
        </div>
        <div>
          <p className="text-[11px] text-text-muted">Atividades da sequência</p>
          <p className="font-syne text-xl font-extrabold text-text-primary numeric leading-tight">
            {activitiesInStreak}
          </p>
        </div>
      </div>

      {/* Weekday header */}
      <div className="grid grid-cols-7 gap-1.5 mb-1.5">
        {WEEKDAYS.map((d, i) => (
          <div key={i} className="text-center text-[10px] text-text-muted/70 font-medium">
            {d}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-x-1.5 gap-y-2">
        {grid.map((cell, i) => {
          const active = activeSet.has(cell.date)
          const isToday = cell.date === todayStr
          return (
            <div
              key={i}
              className="flex h-8 items-center justify-center"
            >
              <span
                className={`flex h-6 min-w-6 items-center justify-center rounded-lg px-1.5 text-[10px] font-bold transition-colors ${
                  !cell.inMonth
                    ? 'text-text-muted/20'
                    : active
                      ? 'border border-brand-primary/35 bg-brand-primary/20 text-brand-primary shadow-[0_0_14px_rgba(212,245,106,0.16)]'
                      : isToday
                        ? 'border border-white/20 bg-white/[0.045] text-text-primary'
                        : 'border border-white/[0.06] bg-white/[0.018] text-text-muted/70'
                }`}
              >
                {cell.day}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
