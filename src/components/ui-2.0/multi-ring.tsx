export interface Ring {
  /** 0–1 progress */
  value: number
  color?: string
  /** Optional label inside the ring (only shown for the first ring). */
  label?: string
}

export interface MultiRingProps {
  size?: number
  rings: Ring[]
  /** Track color (background). */
  track?: string
  className?: string
}

export function MultiRing({ size = 160, rings, track = 'var(--color-bg3)', className }: MultiRingProps) {
  const stroke = Math.max(8, size * 0.08)
  const gap = stroke * 0.6
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className={className} aria-hidden>
      {rings.map((ring, i) => {
        const r = size / 2 - stroke / 2 - i * (stroke + gap)
        const c = 2 * Math.PI * r
        const offset = c * (1 - Math.max(0, Math.min(1, ring.value)))
        const color = ring.color ?? 'var(--color-primary)'
        return (
          <g key={i} transform={`rotate(-90 ${size / 2} ${size / 2})`}>
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
            <circle
              cx={size / 2} cy={size / 2} r={r}
              fill="none"
              stroke={color}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={c}
              strokeDashoffset={offset}
              style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.16,1,0.3,1)' }}
            />
          </g>
        )
      })}
    </svg>
  )
}
