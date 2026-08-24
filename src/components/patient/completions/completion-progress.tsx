interface Props {
  done: number
  total: number
  label?: string
  accent?: 'accent' | 'orange' | 'teal'
}

const ACCENT_BAR = {
  accent: 'from-brand-accent to-brand-teal',
  orange: 'from-brand-orange to-brand-accent',
  teal: 'from-brand-teal to-brand-accent',
} as const

export function CompletionProgress({ done, total, label, accent = 'accent' }: Props) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0
  const unitLabel = label ?? 'concluídas'

  return (
    <div className="bg-app-bg2 border border-border-subtle rounded-cardLg p-4 space-y-2.5">
      <div className="flex items-end justify-between">
        <div>
          <p className="label-eyebrow">Frequência semanal</p>
          <p className="font-syne text-xl font-bold text-text-primary numeric leading-tight">
            {done} <span className="text-sm font-semibold text-text-muted">de {total} {unitLabel}</span>
          </p>
        </div>
        <span className="font-syne text-sm font-bold text-brand-accent numeric">{pct}%</span>
      </div>
      <div className="h-1.5 bg-[var(--material-active)] rounded-full overflow-hidden">
        <div
          className={`h-full bg-gradient-to-r ${ACCENT_BAR[accent]} rounded-full transition-all duration-500`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
