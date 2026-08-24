import { cn } from '@/lib/utils'

export type NavBadgeVariant = 'ia' | 'novo' | 'live' | 'beta'

const BADGE_LABEL: Record<NavBadgeVariant, string> = {
  ia: 'IA',
  novo: 'NOVO',
  // Preserva fidelidade visual com DoctorShell legacy (era 'AO VIVO', não 'LIVE').
  live: 'AO VIVO',
  beta: 'BETA',
}

const BADGE_STYLES: Record<NavBadgeVariant, string> = {
  ia: 'bg-brand-primary-soft-15 text-brand-primary',
  novo: 'bg-brand-primary text-on-primary',
  live: 'bg-brand-red text-white',
  beta: 'bg-brand-purple text-white',
}

interface Props {
  variant: NavBadgeVariant
  className?: string
}

/**
 * NavBadgePill — pill pequeno pra badges em nav items.
 * 4 variants: ia/novo/live/beta. `live` tem pulse animation.
 *
 * Apex Excellence Foundation PR 0b/16. Single-source extraído de Doctor V2.
 */
export function NavBadgePill({ variant, className }: Props) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[8.5px] font-syne font-bold uppercase tracking-[0.08em] leading-none',
        BADGE_STYLES[variant],
        className
      )}
    >
      {variant === 'live' && (
        <span
          aria-hidden
          className="h-1.5 w-1.5 rounded-full bg-white animate-pulse"
        />
      )}
      {BADGE_LABEL[variant]}
    </span>
  )
}
