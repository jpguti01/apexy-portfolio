import { type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface PageHeaderProps {
  /** Title shown in the product display font. */
  title: string
  /**
   * Subtitle line under the title. Use mid-dots (·) to separate context items
   * (e.g. "Lucas Pereira · Bulk hipertrofia · 2400kcal"). Accepts ReactNode for
   * richer content (links, badges).
   */
  subtitle?: ReactNode
  /** Right-side action area (CTAs, filters, segmented controls). */
  actions?: ReactNode
  /** Optional small element rendered inline next to the title (eg. HelpContextButton). */
  titleAccessory?: ReactNode
  className?: string
}

/**
 * Standard page header for doctor (and migrated patient) pages.
 *
 * Pattern from Design 2.0 prototype:
 * ┌──────────────────────────────────────────────┐
 * │ Big display title               [actions →] │
 * │ subtitle · context · numbers                 │
 * └──────────────────────────────────────────────┘
 *
 * Stacks vertically on mobile (actions wrap below).
 */
export function PageHeader({ title, subtitle, actions, titleAccessory, className }: PageHeaderProps) {
  return (
    <header
      className={cn(
        'flex flex-col gap-3 mb-6 md:mb-8',
        'md:flex-row md:items-end md:justify-between md:gap-6',
        className,
      )}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h1
            className="font-syne text-[26px] md:text-[34px] font-extrabold text-text-primary leading-[1.05]"
            style={{ letterSpacing: '0' }}
          >
            {title}
          </h1>
          {titleAccessory}
        </div>
        {subtitle && (
          <p className="mt-1.5 text-sm text-text-muted">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 md:flex-nowrap md:flex-shrink-0">
          {actions}
        </div>
      )}
    </header>
  )
}
