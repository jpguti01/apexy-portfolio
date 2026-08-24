import { twMerge } from 'tailwind-merge'

export interface BarProps {
  /** 0–1 */
  value: number
  color?: string
  height?: number
  className?: string
}

export function Bar({ value, color = 'var(--color-primary)', height = 6, className }: BarProps) {
  const pct = Math.max(0, Math.min(1, value))
  return (
    <div
      data-design="2.0"
      style={{ height }}
      className={twMerge('w-full rounded-pill bg-[var(--color-bg3)] overflow-hidden', className)}
    >
      <div
        style={{ width: `${pct * 100}%`, height: '100%', background: color }}
        className="rounded-pill transition-[width] duration-500"
      />
    </div>
  )
}
