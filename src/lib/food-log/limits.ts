// Limites de fotos do food-log por tier. Métrica DIÁRIA porque uso natural
// é logar 3-4 refeições por dia. Master ganha mais cota + retry com Sonnet
// quando Haiku falha em parsear (foto ambígua, ângulo difícil).

export type FoodLogTier = 'free' | 'pro' | 'master'

export interface FoodLogTierLimits {
  dailySnaps: number
  model: 'haiku' | 'sonnet'
  retryWithSonnet: boolean
}

export const FOOD_LOG_LIMITS: Record<FoodLogTier, FoodLogTierLimits> = {
  free: { dailySnaps: 2, model: 'haiku', retryWithSonnet: false },
  pro: { dailySnaps: 10, model: 'haiku', retryWithSonnet: false },
  master: { dailySnaps: 30, model: 'haiku', retryWithSonnet: true },
}

export function getDailySnapsQuota(tier: FoodLogTier): number {
  return FOOD_LOG_LIMITS[tier].dailySnaps
}

export function shouldRetryWithSonnet(tier: FoodLogTier): boolean {
  return FOOD_LOG_LIMITS[tier].retryWithSonnet
}

export function getModelForTier(tier: FoodLogTier): 'haiku' | 'sonnet' {
  return FOOD_LOG_LIMITS[tier].model
}

/** Mapeia tier interno para o ID exato do modelo Anthropic. */
export function modelIdFor(model: 'haiku' | 'sonnet'): string {
  return model === 'sonnet' ? 'claude-sonnet-4-6' : 'claude-haiku-4-5'
}
