'use client'

import { useId } from 'react'
import type { AchievementTier } from '@/lib/achievements/tiers'
import { TIER_CONFIG, normalizeAchievementTier } from '@/lib/achievements/tiers'
import { cn } from '@/lib/utils'

interface Props {
  tier: AchievementTier
  size?: number
  className?: string
}

type SymbolKind =
  | 'sprout'
  | 'motion'
  | 'sunFood'
  | 'mind'
  | 'community'
  | 'compass'
  | 'ancestral'
  | 'holistic'

type TierDesign = {
  kind: SymbolKind
  plate: string
  ringOpacity: number
  ornament: 'none' | 'corners' | 'orbit' | 'rays' | 'crown'
}

const TIER_DESIGN: Record<AchievementTier, TierDesign> = {
  bronze: { kind: 'sprout', plate: 'rounded', ringOpacity: 0.36, ornament: 'corners' },
  prata: { kind: 'motion', plate: 'hex', ringOpacity: 0.42, ornament: 'orbit' },
  ouro: { kind: 'sunFood', plate: 'coin', ringOpacity: 0.5, ornament: 'rays' },
  platina: { kind: 'mind', plate: 'octa', ringOpacity: 0.48, ornament: 'orbit' },
  diamante: { kind: 'community', plate: 'diamond', ringOpacity: 0.56, ornament: 'corners' },
  elite: { kind: 'compass', plate: 'star', ringOpacity: 0.62, ornament: 'orbit' },
  lenda: { kind: 'ancestral', plate: 'crest', ringOpacity: 0.64, ornament: 'rays' },
  surreal: { kind: 'holistic', plate: 'lotus', ringOpacity: 0.72, ornament: 'crown' },
}

function polygonPoints(cx: number, cy: number, r: number, sides: number, rotation = -Math.PI / 2) {
  return Array.from({ length: sides }, (_, i) => {
    const angle = (2 * Math.PI * i) / sides + rotation
    return `${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`
  }).join(' ')
}

function Plate({ design, gradId, color }: { design: TierDesign; gradId: string; color: string }) {
  if (design.plate === 'hex') {
    return (
      <polygon
        points={polygonPoints(50, 50, 36, 6)}
        fill={`url(#${gradId})`}
        fillOpacity="0.24"
        stroke={color}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    )
  }

  if (design.plate === 'octa') {
    return (
      <polygon
        points={polygonPoints(50, 50, 37, 8, Math.PI / 8)}
        fill={`url(#${gradId})`}
        fillOpacity="0.22"
        stroke={color}
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
    )
  }

  if (design.plate === 'diamond') {
    return (
      <>
        <polygon
          points="50,12 82,50 50,88 18,50"
          fill={`url(#${gradId})`}
          fillOpacity="0.24"
          stroke={color}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M18 50h64M50 12 35 50l15 38 15-38Z"
          stroke={color}
          strokeOpacity="0.38"
          strokeWidth="1.2"
          fill="none"
        />
      </>
    )
  }

  if (design.plate === 'star') {
    return (
      <path
        d="M50 9 60 34l27-1-21 17 9 26-25-14-25 14 9-26-21-17 27 1Z"
        fill={`url(#${gradId})`}
        fillOpacity="0.22"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    )
  }

  if (design.plate === 'crest') {
    return (
      <path
        d="M50 10c15 8 25 9 34 9v25c0 20-12 35-34 45-22-10-34-25-34-45V19c9 0 19-1 34-9Z"
        fill={`url(#${gradId})`}
        fillOpacity="0.23"
        stroke={color}
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
    )
  }

  if (design.plate === 'lotus') {
    return (
      <path
        d="M50 10c8 12 8 23 0 35 13-8 24-9 36-1-4 13-13 21-27 24 6 3 11 8 14 14-13 2-22-1-23-1s-10 3-23 1c3-6 8-11 14-14-14-3-23-11-27-24 12-8 23-7 36 1-8-12-8-23 0-35Z"
        fill={`url(#${gradId})`}
        fillOpacity="0.24"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    )
  }

  if (design.plate === 'coin') {
    return (
      <>
        <circle cx="50" cy="50" r="37" fill={`url(#${gradId})`} fillOpacity="0.2" stroke={color} strokeWidth="2.2" />
        <circle cx="50" cy="50" r="27" fill="none" stroke={color} strokeOpacity="0.35" strokeWidth="1.2" />
      </>
    )
  }

  return (
    <rect
      x="17"
      y="17"
      width="66"
      height="66"
      rx="20"
      fill={`url(#${gradId})`}
      fillOpacity="0.22"
      stroke={color}
      strokeWidth="2.2"
    />
  )
}

function Ornament({ design, color }: { design: TierDesign; color: string }) {
  if (design.ornament === 'corners') {
    return (
      <g opacity="0.45" fill="none" stroke={color} strokeWidth="1.3" strokeLinecap="round">
        <path d="M18 31V19h12M70 19h12v12M82 69v12H70M30 81H18V69" />
      </g>
    )
  }

  if (design.ornament === 'orbit') {
    return (
      <g opacity="0.52" fill="none" stroke={color} strokeWidth="1.15">
        <ellipse cx="50" cy="50" rx="45" ry="16" transform="rotate(-24 50 50)" />
        <ellipse cx="50" cy="50" rx="45" ry="16" transform="rotate(24 50 50)" />
        <circle cx="83" cy="38" r="2.3" fill={color} stroke="none" />
      </g>
    )
  }

  if (design.ornament === 'rays') {
    return (
      <g opacity="0.38" stroke={color} strokeWidth="1.3" strokeLinecap="round">
        {Array.from({ length: 12 }, (_, i) => {
          const angle = (Math.PI * 2 * i) / 12 - Math.PI / 2
          return (
            <line
              key={i}
              x1={(50 + Math.cos(angle) * 42).toFixed(1)}
              y1={(50 + Math.sin(angle) * 42).toFixed(1)}
              x2={(50 + Math.cos(angle) * 48).toFixed(1)}
              y2={(50 + Math.sin(angle) * 48).toFixed(1)}
            />
          )
        })}
      </g>
    )
  }

  if (design.ornament === 'crown') {
    return (
      <g opacity="0.62" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M34 18 43 27 50 15l7 12 9-9 3 18H31Z" />
        <path d="M35 38h30" />
      </g>
    )
  }

  return null
}

function RankSymbol({ kind, color, glowId }: { kind: SymbolKind; color: string; glowId: string }) {
  const common = {
    fill: 'none',
    stroke: color,
    strokeWidth: 3,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    filter: `url(#${glowId})`,
  }

  switch (kind) {
    case 'sprout':
      return (
        <g {...common}>
          <path d="M50 68V44" />
          <path d="M50 49c-10-2-18-9-20-21 14 0 22 7 20 21Z" />
          <path d="M50 53c10-3 18-11 20-22-14 0-23 8-20 22Z" />
          <path d="M35 70h30" />
        </g>
      )
    case 'motion':
      return (
        <g {...common}>
          <circle cx="50" cy="27" r="7" fill={color} fillOpacity="0.2" />
          <path d="M46 38 36 52l-12 3" />
          <path d="M50 40 61 50l13-2" />
          <path d="M46 54 39 73" />
          <path d="M55 54 66 72" />
        </g>
      )
    case 'sunFood':
      return (
        <g {...common}>
          <circle cx="50" cy="36" r="11" fill={color} fillOpacity="0.16" />
          <path d="M50 19v-5M50 58v-5M33 36h-5M72 36h-5M38 24l-4-4M62 24l4-4" />
          <path d="M32 67c10-17 26-18 36 0" />
          <path d="M37 63c7 5 19 5 26 0" />
        </g>
      )
    case 'mind':
      return (
        <g {...common}>
          <path d="M38 31c-8 2-12 9-9 17-7 7-3 19 8 20 3 8 15 9 21 2 11 1 18-10 12-20 4-12-8-24-20-18-3-3-7-4-12-1Z" />
          <path d="M42 42c8-2 13 1 15 8M39 56c7 1 12 4 15 11M56 36c1 8 5 13 13 14" />
          <circle cx="50" cy="51" r="3" fill={color} />
        </g>
      )
    case 'community':
      return (
        <g {...common}>
          <circle cx="50" cy="35" r="8" fill={color} fillOpacity="0.16" />
          <circle cx="31" cy="56" r="6" />
          <circle cx="69" cy="56" r="6" />
          <path d="M40 68c4-9 16-9 20 0" />
          <path d="M22 72c3-7 14-8 19-2M59 70c5-6 16-5 19 2" />
          <path d="M37 56 50 43l13 13" />
        </g>
      )
    case 'compass':
      return (
        <g {...common}>
          <circle cx="50" cy="50" r="25" />
          <path d="M58 24v8M58 68v8M24 50h8M68 50h8" />
          <path d="M61 37 54 57 36 64l7-20Z" fill={color} fillOpacity="0.18" />
          <circle cx="50" cy="50" r="3" fill={color} />
        </g>
      )
    case 'ancestral':
      return (
        <g {...common}>
          <path d="M50 22v56" />
          <path d="M50 35c-12-9-24-5-28 5 12 9 24 5 28-5Z" />
          <path d="M50 45c12-9 24-5 28 5-12 9-24 5-28-5Z" />
          <path d="M36 71c8 6 20 6 28 0" />
          <path d="M42 22h16" />
        </g>
      )
    case 'holistic':
      return (
        <g {...common}>
          <path d="M50 25c7 9 7 17 0 25-7-8-7-16 0-25Z" fill={color} fillOpacity="0.18" />
          <path d="M50 50c-10-8-20-8-29 0 7 12 19 15 29 0Z" />
          <path d="M50 50c10-8 20-8 29 0-7 12-19 15-29 0Z" />
          <path d="M35 72c10 5 20 5 30 0" />
          <circle cx="50" cy="50" r="5" fill={color} fillOpacity="0.22" />
        </g>
      )
  }
}

export function TierSeal({ tier, size = 64, className }: Props) {
  const safeTier = normalizeAchievementTier(tier)
  const cfg = TIER_CONFIG[safeTier]
  const design = TIER_DESIGN[safeTier]
  const uid = useId().replace(/:/g, '')
  const gradId = `rank-grad-${safeTier}-${uid}`
  const coreId = `rank-core-${safeTier}-${uid}`
  const glowId = `rank-glow-${safeTier}-${uid}`

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={cn('flex-shrink-0 drop-shadow-[0_0_18px_rgba(212,245,106,0.12)]', className)}
      aria-label={`Rank ${cfg.label}: ${cfg.identity}`}
      role="img"
    >
      <defs>
        <linearGradient id={gradId} x1="10%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.75" />
          <stop offset="42%" stopColor={cfg.colorSoft} />
          <stop offset="100%" stopColor={cfg.color} />
        </linearGradient>
        <radialGradient id={coreId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="46%" stopColor={cfg.colorSoft} stopOpacity="0.9" />
          <stop offset="100%" stopColor={cfg.color} stopOpacity="0.2" />
        </radialGradient>
        <filter id={glowId} x="-45%" y="-45%" width="190%" height="190%">
          <feGaussianBlur stdDeviation="1.7" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <circle cx="50" cy="50" r="46" fill={`url(#${coreId})`} fillOpacity="0.08" />
      <circle
        cx="50"
        cy="50"
        r="45"
        fill="none"
        stroke={cfg.color}
        strokeOpacity={design.ringOpacity}
        strokeWidth="1"
      />
      <Ornament design={design} color={cfg.color} />
      <Plate design={design} gradId={gradId} color={cfg.color} />
      <circle cx="50" cy="50" r="24" fill={`url(#${coreId})`} fillOpacity="0.08" />
      <RankSymbol kind={design.kind} color={cfg.color} glowId={glowId} />
    </svg>
  )
}
