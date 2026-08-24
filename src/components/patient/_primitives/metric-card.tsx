import Link from 'next/link'
import { type ReactNode } from 'react'
import { ArrowUp, ArrowDown, Minus, ArrowUpRight, type LucideIcon } from 'lucide-react'
import { ApexyIconBadge, type ApexyIconTone } from '@/components/brand/apexy-icon-badge'
import { cn } from '@/lib/utils'

type IconColor = 'lime' | 'orange' | 'teal' | 'purple' | 'red' | 'blue' | 'amber'

const ICON_TONES: Record<IconColor, ApexyIconTone> = {
  lime: 'lime',
  orange: 'orange',
  teal: 'lime',
  purple: 'purple',
  red: 'red',
  blue: 'lime',
  amber: 'gold',
}

interface MetricCardProps {
  icon: LucideIcon
  iconColor?: IconColor
  value: string | number
  unit?: string
  label: string
  context?: ReactNode
  trend?: 'up' | 'down' | 'flat'
  href?: string
  onClick?: () => void
  loading?: boolean
  className?: string
}

const TREND_ICONS = { up: ArrowUp, down: ArrowDown, flat: Minus }
const TREND_COLORS = {
  up: 'text-brand-primary',
  down: 'text-red-400',
  flat: 'text-[var(--color-muted)]',
}

/**
 * MetricCard — generalização de StreakCard / WeightProgressCard / etc.
 * Pattern: icon-tile + big number syne + label + context.
 * Apex Excellence Fase 2A.0/16 patient primitives.
 */
export function MetricCard({
  icon: Icon,
  iconColor = 'lime',
  value,
  unit,
  label,
  context,
  trend,
  href,
  onClick,
  loading,
  className,
}: MetricCardProps) {
  if (loading) {
    return (
      <div className={cn('apex-card p-4 animate-pulse', className)}>
        <div className="h-8 w-8 rounded-lg bg-[var(--color-bg2)] mb-3" />
        <div className="h-8 w-2/3 bg-[var(--color-bg2)] rounded mb-2" />
        <div className="h-3 w-1/3 bg-[var(--color-bg2)] rounded" />
      </div>
    )
  }

  const TrendIcon = trend ? TREND_ICONS[trend] : null

  const content = (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            'radial-gradient(circle at 22% 18%, rgb(var(--color-primary-rgb) / 0.12), transparent 32%), linear-gradient(145deg, rgba(255,255,255,0.045), transparent 42%)',
        }}
      />
      <div aria-hidden className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
      <div className="relative z-10 flex items-start justify-between gap-3">
        <ApexyIconBadge icon={Icon} tone={ICON_TONES[iconColor]} size="sm" className="mb-3" />
        {(href || onClick) && (
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-[var(--color-muted)] transition-colors group-hover:text-brand-primary">
            <ArrowUpRight size={12} />
          </span>
        )}
      </div>
      <div className="relative z-10">
      <div className="flex items-baseline gap-1 mb-1">
        <span className="font-syne text-3xl font-semibold text-[var(--color-text)]">{value}</span>
        {unit && <span className="text-sm text-[var(--color-muted)]">{unit}</span>}
        {TrendIcon && <TrendIcon className={cn('h-3 w-3 ml-1', TREND_COLORS[trend!])} />}
      </div>
      <p className="text-[10px] uppercase tracking-wider text-[var(--color-muted)]">{label}</p>
      {context && <div className="mt-2 text-xs text-[var(--color-muted)]">{context}</div>}
      </div>
      <div aria-hidden className="relative z-10 mt-4 h-1 overflow-hidden rounded-full bg-white/[0.045]">
        <div
          className="h-full w-2/5 rounded-full bg-brand-primary/80 shadow-[0_0_16px_rgb(var(--color-primary-rgb)/0.35)] transition-all duration-500 group-hover:w-3/5"
        />
      </div>
    </>
  )

  const baseClasses = cn(
    'group relative isolate overflow-hidden apex-card p-4 text-left transition-all duration-300',
    (href || onClick) && 'cursor-pointer hover:-translate-y-0.5 hover:bg-[var(--color-bg2)] hover:shadow-[0_18px_42px_rgba(0,0,0,0.24)]',
    className
  )

  if (href) {
    return <Link href={href} className={baseClasses}>{content}</Link>
  }

  if (onClick) {
    return <button type="button" onClick={onClick} className={baseClasses}>{content}</button>
  }

  return <div className={baseClasses}>{content}</div>
}
