import { cn } from '@/lib/utils'

interface Props {
  withHero?: boolean
  className?: string
}

/**
 * HeroSkeleton — placeholder específico do PageHero. Zero layout shift.
 * Apex Excellence Fase 2A.0/16 patient primitives.
 */
export function HeroSkeleton({ withHero, className }: Props) {
  return (
    <div className={cn('w-full space-y-3', className)}>
      <div className="flex items-start gap-3">
        <div className="shrink-0 h-10 w-10 rounded-full bg-[var(--color-bg2)] animate-pulse" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-1/3 bg-[var(--color-bg2)] rounded animate-pulse" />
          <div className="h-8 w-3/5 bg-[var(--color-bg2)] rounded animate-pulse" />
          <div className="h-2 w-2/5 bg-[var(--color-bg2)] rounded animate-pulse" />
        </div>
      </div>
      {withHero && (
        <div className="h-32 w-full rounded-2xl bg-[var(--color-bg2)] animate-pulse" />
      )}
    </div>
  )
}
