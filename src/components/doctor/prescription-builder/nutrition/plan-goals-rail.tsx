'use client'

import { useMemo, useState } from 'react'
import { ApexClinicoIcon } from '@/components/icons/apex-clinico-icon'

interface CurrentMacros {
  calories: number
  protein: number
  carbs: number
  fat: number
}

interface Targets {
  kcal: string
  protein: string
  carbs: string
  fat: string
}

interface Props {
  current: CurrentMacros
  targets: Targets
  onChange: (next: Targets) => void
}

function GoalCell({
  label, unit, value, current, onChange,
}: {
  label: string
  unit: string
  value: string
  current: number
  onChange: (v: string) => void
}) {
  const target = parseFloat(value) || 0
  const pct = target > 0 ? Math.round((current / target) * 100) : 0
  const overshoot = target > 0 && current > target

  return (
    <div className="flex flex-col gap-1.5">
      <span className="label-uppercase font-syne text-[9px] font-bold tracking-[0.14em] text-text-muted">
        {label}
      </span>
      <div className="flex items-baseline gap-1">
        <input
          type="number"
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="—"
          className="num-no-spin w-full bg-transparent border-0 p-0 font-syne text-[28px] font-extrabold text-text-primary leading-none outline-none focus:text-brand-primary placeholder:text-text-muted/40"
        />
        <span className="text-[11px] text-text-muted flex-shrink-0">{unit}</span>
      </div>
      {target > 0 && (
        <div className="space-y-0.5">
          <div className="h-1 rounded-full overflow-hidden bg-[var(--color-bg3)]">
            <div
              className="h-full rounded-full transition-[width] duration-500"
              style={{
                width: `${Math.min(100, pct)}%`,
                background: overshoot
                  ? 'var(--brand-orange)'
                  : 'var(--color-primary)',
              }}
            />
          </div>
          <p className="text-[10px] font-mono text-text-muted">
            {current.toFixed(0)}{unit} ({pct}%)
          </p>
        </div>
      )}
    </div>
  )
}

export function PlanGoalsRail({ current, targets, onChange }: Props) {
  const [showReview, setShowReview] = useState(false)
  const review = useMemo(() => {
    const target = {
      kcal: Number(targets.kcal),
      protein: Number(targets.protein),
      carbs: Number(targets.carbs),
      fat: Number(targets.fat),
    }
    if (Object.values(target).some((value) => !Number.isFinite(value) || value <= 0)) {
      return ['Preencha as quatro metas para revisar a coerência energética do plano.']
    }

    const messages: string[] = []
    const macroKcal = target.protein * 4 + target.carbs * 4 + target.fat * 9
    const kcalGap = macroKcal - target.kcal
    if (Math.abs(kcalGap) > Math.max(50, target.kcal * 0.05)) {
      messages.push(`As metas de macros somam ${Math.round(macroKcal)} kcal, diferença de ${Math.round(kcalGap)} kcal em relação ao alvo.`)
    }

    const comparisons = [
      ['calorias', current.calories, target.kcal, 'kcal'],
      ['proteína', current.protein, target.protein, 'g'],
      ['carboidratos', current.carbs, target.carbs, 'g'],
      ['gorduras', current.fat, target.fat, 'g'],
    ] as const
    for (const [label, actual, goal, unit] of comparisons) {
      const gap = actual - goal
      if (Math.abs(gap) > goal * 0.1) {
        messages.push(`O plano está ${Math.abs(gap).toFixed(0)}${unit} ${gap > 0 ? 'acima' : 'abaixo'} da meta de ${label}.`)
      }
    }
    if (messages.length === 0) messages.push('Metas e totais do plano estão coerentes dentro da margem de 10%.')
    return messages
  }, [current, targets])

  return (
    <aside className="lg:sticky lg:top-6 space-y-4">
      <section className="bg-surface rounded-card border border-[var(--color-border)] p-5">
        <div className="flex items-center gap-1.5 mb-4">
          <span className="text-text-muted">—</span>
          <p className="label-uppercase font-syne text-[10px] font-bold tracking-[0.14em] text-text-muted">
            Metas do plano
          </p>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-5">
          <GoalCell
            label="Kcal alvo"
            unit=""
            value={targets.kcal}
            current={current.calories}
            onChange={(v) => onChange({ ...targets, kcal: v })}
          />
          <GoalCell
            label="Proteína"
            unit="g"
            value={targets.protein}
            current={current.protein}
            onChange={(v) => onChange({ ...targets, protein: v })}
          />
          <GoalCell
            label="Carbo"
            unit="g"
            value={targets.carbs}
            current={current.carbs}
            onChange={(v) => onChange({ ...targets, carbs: v })}
          />
          <GoalCell
            label="Gordura"
            unit="g"
            value={targets.fat}
            current={current.fat}
            onChange={(v) => onChange({ ...targets, fat: v })}
          />
        </div>
      </section>

      <section className="bg-surface rounded-card border border-[var(--color-border)] p-5">
        <div className="flex items-center gap-1.5 mb-2">
          <span className="text-text-muted">—</span>
          <p className="label-uppercase font-syne text-[10px] font-bold tracking-[0.14em] text-text-muted">
            Apex Clínico
          </p>
          <span className="ml-auto text-[8.5px] font-syne font-bold tracking-[0.08em] uppercase rounded-full px-1.5 py-0.5 leading-none bg-brand-primary-soft-15 text-brand-primary">
            Check
          </span>
        </div>
        <p className="text-xs text-text-muted leading-relaxed">
          Compare as metas com os totais do plano e confira se as calorias
          declaradas são compatíveis com proteínas, carboidratos e gorduras.
        </p>
        <button
          type="button"
          onClick={() => setShowReview((visible) => !visible)}
          aria-expanded={showReview}
          className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-brand-primary hover:underline"
        >
          <ApexClinicoIcon size={11} /> {showReview ? 'Ocultar revisão' : 'Revisar metas'}
        </button>
        {showReview && (
          <ul className="mt-3 space-y-2 border-t border-[var(--color-border)] pt-3" aria-live="polite">
            {review.map((message) => (
              <li key={message} className="text-[11px] leading-relaxed text-text-secondary">
                {message}
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  )
}
