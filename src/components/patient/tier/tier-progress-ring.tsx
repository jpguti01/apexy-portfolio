'use client'

import { motion } from 'framer-motion'
import { TIER_CONFIG, getTierForLevel } from '@/lib/achievements/tiers'
import { getXpProgressInLevel } from '@/lib/achievements/level'
import { cn } from '@/lib/utils'

interface Props {
  xp: number
  level: number
  /** Tamanho em px do anel externo. */
  size?: number
  /** Espessura do traço. */
  strokeWidth?: number
  /** Children renderizados no centro do anel (ex: TierSeal grande). */
  children?: React.ReactNode
  className?: string
}

/**
 * Anel concêntrico estilo Apple Fitness:
 * - Anel externo: progresso DENTRO do nível atual (0..1 do XP pro próximo level)
 * - Anel interno (mais fino): tier color em background
 *
 * Children no centro renderiza TierSeal grande ou similar.
 */
export function TierProgressRing({
  xp,
  level,
  size = 280,
  strokeWidth = 12,
  children,
  className,
}: Props) {
  const tier = getTierForLevel(level)
  const cfg = TIER_CONFIG[tier]
  const { progress } = getXpProgressInLevel(xp)

  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - progress)

  return (
    <div className={cn('relative inline-block', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        {/* Background ring (faixa de fundo, opacidade baixa) */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={cfg.color}
          strokeOpacity="0.18"
          strokeWidth={strokeWidth}
        />
        {/* Progress ring (preenche até XP atual no nível) */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={cfg.color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {children}
      </div>
    </div>
  )
}
