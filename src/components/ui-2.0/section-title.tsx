import { type ReactNode } from 'react'
import { twMerge } from 'tailwind-merge'

export interface SectionTitle2Props {
  children: ReactNode
  accessory?: ReactNode
  className?: string
}

export function SectionTitle2({ children, accessory, className }: SectionTitle2Props) {
  return (
    <div data-design="2.0" className={twMerge('flex items-center justify-between gap-3 mb-3', className)}>
      <span className="label-uppercase font-syne text-xs font-bold text-[var(--color-muted)]">
        {children}
      </span>
      {accessory && <div>{accessory}</div>}
    </div>
  )
}
