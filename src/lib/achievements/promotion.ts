import { getTierForLevel, type AchievementTier } from './tiers'

export interface TierPromotion {
  fromTier: AchievementTier
  toTier: AchievementTier
  atLevel: number
}

/**
 * Detecta cruzamento de tier entre 2 levels.
 * Retorna null se mesmo tier ou se level diminuiu (idempotente,
 * não dispara dialog de promoção em regressão).
 */
export function detectTierPromotion(
  oldLevel: number,
  newLevel: number,
): TierPromotion | null {
  if (newLevel <= oldLevel) return null
  const fromTier = getTierForLevel(oldLevel)
  const toTier = getTierForLevel(newLevel)
  if (fromTier === toTier) return null
  return { fromTier, toTier, atLevel: newLevel }
}
