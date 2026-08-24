'use client'

import { twMerge } from 'tailwind-merge'

export interface SegmentedOption<T extends string> {
  value: T
  label: string
}

export interface Segmented2Props<T extends string> {
  options: SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  className?: string
}

export function Segmented2<T extends string>({ options, value, onChange, className }: Segmented2Props<T>) {
  return (
    <div
      data-design="2.0"
      className={twMerge(
        'inline-flex items-center gap-1 rounded-pill bg-[var(--color-bg2)] p-1 border border-[var(--color-border)]',
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={twMerge(
              'h-8 px-3 rounded-pill text-xs font-medium font-body transition-colors',
              active
                ? 'bg-[var(--color-primary)] text-on-primary'
                : 'text-[var(--color-muted)] hover:text-[var(--color-text)]',
            )}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
