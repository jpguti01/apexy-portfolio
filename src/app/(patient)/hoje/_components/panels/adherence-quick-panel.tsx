import { TrendingUp } from 'lucide-react'
import { SecondaryPanel } from './secondary-panel'
import { ApexInsight } from '@/components/patient/hoje/insights/apex-insight'
import { ApexQuickAskButton } from '@/components/patient/hoje/insights/apex-quick-ask-button'

interface Props {
  adherencePct: number
  sectorsDone: number
  sectorsPending?: string[]
  insight?: string | null
}

export function AdherenceQuickPanel({ adherencePct, sectorsDone, sectorsPending, insight }: Props) {
  return (
    <SecondaryPanel>
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp size={14} className="text-brand-primary" />
            <p className="text-[10px] uppercase tracking-[0.14em] font-bold text-text-muted">
              Adesão hoje
            </p>
          </div>
          <ApexQuickAskButton
            panel="adherence"
            state={{ adherencePct, sectorsPending: sectorsPending ?? [] }}
          />
        </div>
        <div className="flex items-baseline gap-1">
          <span className="font-syne text-3xl font-black text-text-primary leading-none tabular-nums">
            {adherencePct}
          </span>
          <span className="text-[11px] text-text-muted">%</span>
        </div>
        <div className="flex gap-1">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-all ${
                i < sectorsDone ? 'bg-brand-primary' : 'bg-white/8'
              }`}
            />
          ))}
        </div>
        <p className="text-[10px] text-text-faint">{sectorsDone}/4 metas</p>
        {insight && <ApexInsight content={insight} variant="compact" />}
      </div>
    </SecondaryPanel>
  )
}
