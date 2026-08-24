import { type ReactNode } from 'react'
import { twMerge } from 'tailwind-merge'

export interface Stat2Props {
  label: string
  value: ReactNode
  delta?: ReactNode
  /** Compact variant for dense KPI rows. */
  tiny?: boolean
  prefix?: ReactNode
  suffix?: ReactNode
  className?: string
}

export function Stat2({ label, value, delta, tiny = false, prefix, suffix, className }: Stat2Props) {
  return (
    <div data-design="2.0" className={twMerge('flex flex-col gap-1', className)}>
      <span className={twMerge(
        'label-uppercase font-syne text-[var(--color-muted)]',
        tiny ? 'text-[9px]' : 'text-[10px]',
      )}>
        {label}
      </span>
      <div className="flex items-baseline gap-1">
        {prefix && <span className="text-[var(--color-muted)]">{prefix}</span>}
        <span className={twMerge(
          'font-syne font-bold text-[var(--color-text)]',
          tiny ? 'text-2xl' : 'text-4xl',
        )}>
          {value}
        </span>
        {suffix && <span className="text-[var(--color-muted)]">{suffix}</span>}
      </div>
      {delta && (
        <span className="font-mono text-[11px] text-[var(--color-accent)]">{delta}</span>
      )}
    </div>
  )
}
