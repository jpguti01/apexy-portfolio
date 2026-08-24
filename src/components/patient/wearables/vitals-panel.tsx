import { Heart, Moon, Footprints, Sparkles } from 'lucide-react'
import { formatProviderName } from '@/lib/wearables/providers'
import type { VitalsContext } from '@/lib/wearables/data'
import { getStepsGoal } from '@/lib/wearables/data'

interface Props {
  context: VitalsContext
}

/**
 * Painel cockpit pra wearable data. Renderização condicional pelo caller —
 * só passa context se houver pelo menos 1 vital.
 *
 * Campos null individualmente são escondidos elegantemente (linha some).
 */
export function VitalsPanel({ context: ctx }: Props) {
  const providerName = formatProviderName(ctx.dataOrigin)
  const stepsGoal = getStepsGoal()
  const stepsPct = ctx.steps !== null
    ? Math.min(100, Math.round((ctx.steps / stepsGoal) * 100))
    : 0

  return (
    <div data-design="2.0" className="cockpit-primary-panel p-4 h-full">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[10px] uppercase tracking-[0.14em] font-bold text-text-muted flex items-center gap-1.5">
          <Sparkles size={11} className="text-brand-primary" />
          Vitals
        </p>
        <span className="text-[10px] text-text-faint">{providerName}</span>
      </div>

      <div className="space-y-2.5">
        {ctx.sleepHours !== null && (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Moon size={12} className="text-blue-400" />
              <span className="text-[11px] text-text-muted">Sono</span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-syne text-sm font-bold text-text-primary tabular-nums">
                {formatHours(ctx.sleepHours)}
              </span>
              {ctx.sleepScore !== null && (
                <span className="text-[10px] text-text-faint">· {ctx.sleepScore}</span>
              )}
            </div>
          </div>
        )}

        {ctx.hrRestBpm !== null && (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Heart size={12} className="text-red-400" />
              <span className="text-[11px] text-text-muted">HR rest</span>
            </div>
            <span className="font-syne text-sm font-bold text-text-primary tabular-nums">
              {ctx.hrRestBpm} <span className="text-[10px] text-text-faint">bpm</span>
            </span>
          </div>
        )}

        {ctx.recoveryScore !== null && (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Sparkles size={12} className="text-purple-400" />
              <span className="text-[11px] text-text-muted">Recovery</span>
            </div>
            <span className="font-syne text-sm font-bold text-text-primary tabular-nums">
              {ctx.recoveryScore}<span className="text-[10px] text-text-faint">%</span>
            </span>
          </div>
        )}

        {ctx.steps !== null && (
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Footprints size={12} className="text-brand-primary" />
                <span className="text-[11px] text-text-muted">Passos</span>
              </div>
              <span className="font-syne text-sm font-bold text-text-primary tabular-nums">
                {ctx.steps.toLocaleString('pt-BR')}
                <span className="text-[10px] text-text-faint"> / {stepsGoal.toLocaleString('pt-BR')}</span>
              </span>
            </div>
            <div className="w-full h-1 rounded-full bg-white/5 overflow-hidden">
              <div
                className="h-full bg-brand-primary/80 rounded-full transition-all"
                style={{ width: `${stepsPct}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function formatHours(decimalHours: number): string {
  const totalMin = Math.round(decimalHours * 60)
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return `${h}h${String(m).padStart(2, '0')}`
}
