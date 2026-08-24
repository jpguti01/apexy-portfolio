import { cn } from '@/lib/utils'

interface Props {
  children: React.ReactNode
  actionable?: boolean
  className?: string
}

export function SecondaryPanel({ children, actionable = false, className }: Props) {
  return (
    <div
      className={cn(
        'cockpit-secondary-panel p-4 h-full',
        actionable && 'cockpit-panel-actionable',
        className,
      )}
    >
      {children}
    </div>
  )
}
