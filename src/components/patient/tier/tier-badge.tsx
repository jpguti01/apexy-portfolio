'use client'

import { TierSeal } from './tier-seal'
import { TIER_CONFIG, normalizeAchievementTier, type AchievementTier } from '@/lib/achievements/tiers'
import { cn } from '@/lib/utils'

type Size = 'sm' | 'md' | 'lg'

interface Props {
  tier: AchievementTier
  level?: number
  size?: Size
  showLabel?: boolean
  className?: string
}

const SIZE_MAP: Record<Size, { seal: number; text: string; gap: string }> = {
  sm: { seal: 20, text: 'text-[11px]', gap: 'gap-1.5' },
  md: { seal: 32, text: 'text-sm', gap: 'gap-2' },
  lg: { seal: 64, text: 'text-base', gap: 'gap-3' },
}

/**
 * Badge inline com selo + label opcional ("Lv.27 · Ouro") em 3 tamanhos.
 * Usado no header da sidebar, em cards, e em qualquer lugar que precisa
 * representar o tier do paciente em formato horizontal.
 */
export function TierBadge({
  tier,
  level,
  size = 'md',
  showLabel = true,
  className,
}: Props) {
  const sizes = SIZE_MAP[size]
  const safeTier = normalizeAchievementTier(tier)
  const cfg = TIER_CONFIG[safeTier]
  return (
    <div className={cn('inline-flex items-center', sizes.gap, className)}>
      <TierSeal tier={safeTier} size={sizes.seal} />
      {showLabel && (
        <span
          className={cn('font-syne font-bold tracking-tight', sizes.text)}
          style={{ color: cfg.color }}
        >
          {level != null ? `Lv.${level} · ` : ''}
          {cfg.label}
        </span>
      )}
    </div>
  )
}
