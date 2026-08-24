import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { twMerge } from 'tailwind-merge'

type Tone = 'success' | 'danger' | 'warning' | 'accent' | 'neutral'
type Size = 'xs' | 'sm' | 'md'

export interface Pill2Props extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone
  /** Soft variant: muted background, colored text. */
  soft?: boolean
  size?: Size
  icon?: ReactNode
}

const SOLID: Record<Tone, string> = {
  success: 'bg-[var(--color-primary)] text-on-primary',
  danger:  'bg-[var(--brand-red)] text-white',
  warning: 'bg-[var(--brand-orange)] text-[#1a0800]',
  accent:  'bg-[var(--color-accent)] text-on-primary',
  neutral: 'bg-[var(--color-bg3)] text-[var(--color-text)]',
}

const SOFT: Record<Tone, string> = {
  success: 'bg-brand-primary-soft-15 text-brand-primary',
  danger:  'bg-[rgba(245,90,90,0.15)]  text-[var(--brand-red)]',
  warning: 'bg-[rgba(245,135,74,0.15)] text-[var(--brand-orange)]',
  accent:  'bg-[rgba(212,245,106,0.15)] text-[var(--color-accent)]',
  neutral: 'bg-[var(--color-bg3)] text-[var(--color-muted)]',
}

const SIZE: Record<Size, string> = {
  xs: 'h-5 px-2 text-[10px] gap-1',
  sm: 'h-6 px-2.5 text-[11px] gap-1',
  md: 'h-7 px-3 text-xs gap-1.5',
}

export const Pill2 = forwardRef<HTMLSpanElement, Pill2Props>(function Pill2(
  { tone = 'neutral', soft = false, size = 'sm', icon, className, children, ...rest },
  ref,
) {
  return (
    <span
      ref={ref}
      data-design="2.0"
      className={twMerge(
        'inline-flex items-center rounded-pill font-body font-medium uppercase tracking-[0.04em]',
        soft ? SOFT[tone] : SOLID[tone],
        SIZE[size],
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </span>
  )
})
