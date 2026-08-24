import { Droplet } from 'lucide-react'

interface Props {
  currentMl: number
  goalMl: number
}

export function HydrationRingCard({ currentMl, goalMl }: Props) {
  const pct = Math.min(100, (currentMl / goalMl) * 100)
  const r = 30
  const c = 2 * Math.PI * r
  const offset = c * (1 - pct / 100)
  const status = `${Math.round(pct)}%`

  return (
    <div className="apex-card p-4">
      <h3 className="font-syne text-sm font-bold mb-3 flex items-center gap-2">
        <Droplet size={14} className="text-brand-primary" />
        Hidratação hoje
      </h3>
      <div className="flex items-center gap-3">
        <svg width="76" height="76" viewBox="0 0 76 76" className="flex-shrink-0">
          <circle cx="38" cy="38" r={r} fill="none" stroke="var(--color-bg3)" strokeWidth="8" />
          <circle
            cx="38"
            cy="38"
            r={r}
            fill="none"
            stroke="var(--color-primary)"
            strokeWidth="8"
            strokeDasharray={c}
            strokeDashoffset={offset}
            strokeLinecap="round"
            transform="rotate(-90 38 38)"
          />
          <text x="38" y="43" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--color-text)">
            {status}
          </text>
        </svg>
        <div>
          <div className="text-xl font-syne font-extrabold">
            {currentMl}
            <span className="text-xs text-text-muted">ml</span>
          </div>
          <div className="text-[10px] text-text-muted">de {goalMl}ml</div>
        </div>
      </div>
    </div>
  )
}

