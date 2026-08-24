import { type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface PageHeroProps {
  greeting?: string
  title: string
  subtitle?: string
  avatar?: { url?: string; initials: string }
  actions?: ReactNode
  hero?: ReactNode
  className?: string
}

/**
 * PageHero — header reutilizável pras 5 telas paciente diárias.
 *
 * Substitui HojeHero ad-hoc + PageHeader genérico. Mobile-first.
 * Apex Excellence Fase 2A.0/16 patient primitives.
 *
 * Uso:
 * ```tsx
 * <PageHero
 *   greeting="Bom dia, João"
 *   title="Hoje"
 *   subtitle="27 de maio · Streak 7d"
 *   avatar={{ initials: 'JG' }}
 *   actions={<VoiceButton />}
 *   hero={<HojeHeroCard />}
 * />
 * ```
 */
export function PageHero({
  greeting,
  title,
  subtitle,
  avatar,
  actions,
  hero,
  className,
}: PageHeroProps) {
  return (
    <header className={cn('w-full space-y-3', className)}>
      <div className="flex items-start gap-3">
        {avatar && (
          <div className="shrink-0 h-10 w-10 rounded-full bg-[var(--color-bg2)] grid place-items-center text-sm font-semibold text-[var(--color-text)] overflow-hidden">
            {avatar.url ? (

              <img src={avatar.url} alt="" className="h-full w-full object-cover" />
            ) : (
              avatar.initials
            )}
          </div>
        )}
        <div className="flex-1 min-w-0">
          {greeting && (
            <p className="text-sm text-[var(--color-muted)]">{greeting}</p>
          )}
          <h1 className="font-syne text-3xl font-semibold text-[var(--color-text)] truncate">
            {title}
          </h1>
          {subtitle && (
            <p className="text-[10px] uppercase tracking-wider text-[var(--color-muted)] mt-1">
              {subtitle}
            </p>
          )}
        </div>
        {actions && <div className="shrink-0 flex items-center gap-2">{actions}</div>}
      </div>
      {hero && <div className="w-full">{hero}</div>}
    </header>
  )
}
