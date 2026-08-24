import { cn } from '@/lib/utils'

interface Props {
  children: React.ReactNode
  /** Se o painel tem ação primária (CTA, link), aplica hover-convite. */
  actionable?: boolean
  className?: string
}

export function PrimaryPanel({ children, actionable = false, className }: Props) {
  return (
    <div
      className={cn(
        'cockpit-primary-panel p-5 h-full',
        actionable && 'cockpit-panel-actionable cursor-pointer',
        className,
      )}
    >
      {children}
    </div>
  )
}
