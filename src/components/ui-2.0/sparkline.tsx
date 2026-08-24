import { smoothPath, smoothAreaPath, type Point } from '@/lib/charts/smooth-path'

export interface SparklineProps {
  values: number[]
  width?: number
  height?: number
  color?: string
  fill?: string
  className?: string
}

export function Sparkline({ values, width = 80, height = 24, color = 'var(--color-primary)', fill, className }: SparklineProps) {
  if (values.length === 0) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const step = width / Math.max(values.length - 1, 1)
  const points: Point[] = values.map((v, i) => ({
    x: i * step,
    y: height - ((v - min) / range) * height,
  }))
  const linePath = smoothPath(points)
  const fillPath = fill ? smoothAreaPath(points, height) : null
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={className} aria-hidden>
      {fillPath && <path d={fillPath} fill={fill} opacity={0.18} />}
      <path d={linePath} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
