'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { useHoverPrefetch } from '@/lib/nav/prefetch'
import { cn } from '@/lib/utils'
import type { LucideIcon } from 'lucide-react'
import type { ComponentType, ReactNode } from 'react'

export interface NavLinkProps {
  href: string
  label: string
  icon:
    | LucideIcon
    | ComponentType<{
        className?: string
        size?: number
        strokeWidth?: number
        style?: React.CSSProperties
      }>
  active: boolean
  collapsed: boolean
  /** Slot pra NavBadgePill ou outro elemento à direita do label */
  badge?: ReactNode
  /**
   * Variant visual:
   * - `lime-gradient`: gradient + bar lateral (Doctor/Admin)
   * - `subtle-bg`: bg muted (Gym)
   * - `patient-pill`: framer-motion pill animado cross-rota (Patient desktop)
   *
   * Pra `patient-pill` funcionar com layoutId, o ancestor precisa de
   * `<LayoutGroup id="...">`.
   */
  variant?: 'lime-gradient' | 'subtle-bg' | 'patient-pill'
  /** layoutId pra animation cross-rota (variant='patient-pill') */
  activeLayoutId?: string
  /** Aria-label customizado (default = label) */
  ariaLabel?: string
}

/**
 * NavLink primitivo compartilhado entre Gym/Doctor/Admin/Patient V2.
 *
 * Active states:
 * - `lime-gradient`: gradient horizontal brand-primary-soft + bar lateral 3px
 *   com glow + drop-shadow no ícone (Doctor/Admin/Patient pattern)
 * - `subtle-bg`: bg-[var(--color-bg2)] simples (Gym pattern)
 *
 * Hover ambient: layer `bg-white/[0.04]` opacity-0 group-hover:opacity-100
 * (PR 3 review nice-to-have).
 * StrokeWidth: active=2 / inactive=1.75.
 * Collapsed: label some, title attr a11y, ícone center.
 * useHoverPrefetch: prefetch route on hover (PR 14).
 *
 * Apex Excellence Foundation PR 0b/16.
 */
export function NavLink({
  href,
  label,
  icon: Icon,
  active,
  collapsed,
  badge,
  variant = 'lime-gradient',
  activeLayoutId,
  ariaLabel,
}: NavLinkProps) {
  const prefetchProps = useHoverPrefetch(href)

  const isLimeGradient = variant === 'lime-gradient'
  const isPatientPill = variant === 'patient-pill'
  const isSubtleBg = variant === 'subtle-bg'

  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      aria-label={ariaLabel ?? (collapsed ? label : undefined)}
      title={collapsed ? label : undefined}
      {...prefetchProps}
      className={cn(
        'group relative flex items-center text-sm transition-[padding,gap,background-color,color,box-shadow] duration-[340ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
        // Patient-pill usa px customizado pra cobrir todo ancho (não rounded full)
        isPatientPill
          ? collapsed
            ? 'px-0 py-2.5 justify-center gap-0'
            : 'px-4 py-2.5 gap-3'
          : collapsed
            ? 'rounded-xl px-2 py-2 justify-center gap-0'
            : 'rounded-xl px-3 py-2 gap-3',
        active
          ? isPatientPill
            ? 'text-brand-primary'
            : isSubtleBg
              ? 'bg-[var(--color-bg2)] text-[var(--color-text)]'
              : 'text-[var(--color-text)]'
          : isPatientPill
            ? 'text-[var(--color-muted)] hover:bg-[var(--color-bg2)] hover:text-[var(--color-text)]'
            : 'text-[var(--color-muted)] hover:text-[var(--color-text)]'
      )}
      style={
        active && isLimeGradient
          ? {
              background:
                'linear-gradient(90deg, rgb(var(--color-primary-rgb) / 0.14) 0%, rgb(var(--color-primary-rgb) / 0.02) 60%, transparent 100%)',
            }
          : undefined
      }
    >
      {/* Active lateral bar (lime-gradient only) */}
      {active && isLimeGradient && (
        <span
          aria-hidden
          className="absolute left-0 top-1/2 -translate-y-1/2 h-[60%] w-[3px] rounded-r-full bg-brand-primary"
          style={{
            boxShadow:
              '0 0 10px rgb(var(--color-primary-rgb) / 0.6), 0 0 24px rgb(var(--color-primary-rgb) / 0.2)',
          }}
        />
      )}

      {/* Active animated pill (patient-pill only) */}
      {active && isPatientPill && (
        <motion.span
          layoutId={activeLayoutId}
          aria-hidden
          className="absolute inset-0 bg-brand-primary-soft-15 rounded-r-md"
        />
      )}

      {/* Hover ambient layer (inactive lime-gradient only — subtle-bg/patient já têm hover bg) */}
      {!active && isLimeGradient && (
        <span
          aria-hidden
          className="absolute inset-0 rounded-xl bg-white/[0.04] opacity-0 group-hover:opacity-100 transition-opacity"
        />
      )}

      <Icon
        size={17}
        strokeWidth={active ? 2 : 1.75}
        className="shrink-0 relative z-10"
        style={
          active && isLimeGradient
            ? {
                color: 'rgb(var(--color-primary-rgb))',
                filter: 'drop-shadow(0 0 4px rgb(var(--color-primary-rgb) / 0.4))',
              }
            : undefined
        }
      />

      <span className="sidebar-reveal-text relative z-10 truncate flex-1" data-hidden={collapsed}>
        {label}
      </span>

      {badge && (
        <span className="sidebar-reveal-text relative z-10 shrink-0" data-hidden={collapsed}>
          {badge}
        </span>
      )}
    </Link>
  )
}
