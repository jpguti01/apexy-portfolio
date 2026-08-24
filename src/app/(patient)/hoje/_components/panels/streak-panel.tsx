import { Flame } from 'lucide-react'
import { SecondaryPanel } from './secondary-panel'
import { ApexInsight } from '@/components/patient/hoje/insights/apex-insight'
import { ApexQuickAskButton } from '@/components/patient/hoje/insights/apex-quick-ask-button'
import { StreakSaveCTA } from '../quest/streak-save-cta'
import type { StreakSaveEligibility } from '@/lib/streak-protection'

interface Props {
  currentDays: number
  bestDays: number
  insight?: string | null
  saveEligibility?: StreakSaveEligibility | null
}

export function StreakPanel({ currentDays, bestDays, insight, saveEligibility }: Props) {
  return (
    <SecondaryPanel>
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flame size={14} className="text-brand-orange" />
            <p className="text-[10px] uppercase tracking-[0.14em] font-bold text-text-muted">
              Sequência atual
            </p>
          </div>
          <ApexQuickAskButton
            panel="streak"
            state={{ streakDays: currentDays, bestStreakDays: bestDays }}
          />
        </div>
        <div className="flex items-baseline gap-2">
          <span className="font-syne text-5xl font-black text-text-primary leading-none">
            {currentDays}
          </span>
          <span className="text-sm text-text-muted">dias</span>
        </div>
        <p className="text-[11px] text-text-faint">
          Recorde: {bestDays} dias
        </p>
        {insight && <ApexInsight content={insight} variant="compact" />}
        {saveEligibility && <StreakSaveCTA eligibility={saveEligibility} />}
      </div>
    </SecondaryPanel>
  )
}
