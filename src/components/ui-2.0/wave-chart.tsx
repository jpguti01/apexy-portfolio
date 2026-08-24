export interface WaveChartProps {
  values: number[]
  width?: number
  height?: number
  color?: string
  /** Index to highlight (renders a dot). */
  highlight?: number
  className?: string
}

export function WaveChart({ values, width = 320, height = 80, color = 'var(--color-primary)', highlight, className }: WaveChartProps) {
  if (values.length < 2) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const step = width / (values.length - 1)
  const points = values.map((v, i) => ({ x: i * step, y: height - ((v - min) / range) * height }))

  const path = points.reduce((acc, p, i) => {
    if (i === 0) return `M${p.x},${p.y}`
    const prev = points[i - 1]
    const cx = (prev.x + p.x) / 2
    return `${acc} Q${cx},${prev.y} ${cx},${(prev.y + p.y) / 2} T${p.x},${p.y}`
  }, '')

  const hl = highlight !== undefined ? points[highlight] : null
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={className} aria-hidden>
      <path d={path} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" />
      {hl && <circle cx={hl.x} cy={hl.y} r={4} fill={color} />}
    </svg>
  )
}
