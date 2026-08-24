import { Check } from 'lucide-react'

interface Day {
  date: string
  trained: boolean | null
}

interface Props {
  days: Day[]
}

export function WeekStripCard({ days }: Props) {
  return (
    <div className="apex-card p-4">
      <h3 className="font-syne text-sm font-bold mb-3">Últimos dias</h3>
      <div className="grid grid-cols-4 gap-2 text-center">
        {days.map((d) => {
          const date = new Date(d.date + 'T12:00:00')
          const dow = date
            .toLocaleDateString('pt-BR', { weekday: 'short' })
            .replace('.', '')
            .slice(0, 3)
          const cls =
            d.trained === true
              ? 'bg-brand-primary text-on-primary'
              : 'bg-app-bg3 text-text-faint'
          return (
            <div key={d.date}>
              <div className="text-[9px] text-text-faint uppercase mb-1">{dow}</div>
              <div
                className={`mx-auto w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${cls}`}
              >
                {d.trained === true ? <Check className="size-3.5" /> : <span className="size-1 rounded-full bg-current opacity-70" />}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
