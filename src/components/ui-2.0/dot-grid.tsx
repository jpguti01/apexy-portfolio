import { twMerge } from 'tailwind-merge'

export interface DotGridProps {
  size?: number
  spacing?: number
  color?: string
  className?: string
}

export function DotGrid({ size = 1.5, spacing = 16, color = 'var(--color-border)', className }: DotGridProps) {
  return (
    <div
      aria-hidden
      data-design="2.0"
      className={twMerge('pointer-events-none absolute inset-0', className)}
      style={{
        backgroundImage: `radial-gradient(circle, ${color} ${size}px, transparent ${size}px)`,
        backgroundSize: `${spacing}px ${spacing}px`,
      }}
    />
  )
}
