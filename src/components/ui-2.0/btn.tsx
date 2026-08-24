'use client'

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { twMerge } from 'tailwind-merge'

type Tone = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

export interface Btn2Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: Tone
  size?: Size
  icon?: ReactNode
  full?: boolean
  loading?: boolean
}

const TONE: Record<Tone, string> = {
  primary:   'bg-[var(--color-primary)] text-on-primary shadow-[var(--shadow-btn-primary)] hover:shadow-[var(--shadow-btn-primary-hover)]',
  secondary: 'bg-[var(--color-bg2)] text-[var(--color-text)] border border-[var(--color-border-mid)] hover:bg-[var(--color-bg3)]',
  ghost:     'bg-transparent text-[var(--color-text)] hover:bg-[var(--material-control)]',
  danger:    'bg-[var(--brand-red)] text-white hover:opacity-90',
}

const SIZE: Record<Size, string> = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
}

export const Btn2 = forwardRef<HTMLButtonElement, Btn2Props>(function Btn2(
  { tone = 'primary', size = 'md', icon, full, loading, disabled, className, children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      data-design="2.0"
      disabled={disabled || loading}
      className={twMerge(
        'inline-flex items-center justify-center rounded-input font-body font-medium transition-all',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        TONE[tone],
        SIZE[size],
        full ? 'w-full' : '',
        className,
      )}
      {...rest}
    >
      {loading ? (
        <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : icon}
      {children}
    </button>
  )
})
