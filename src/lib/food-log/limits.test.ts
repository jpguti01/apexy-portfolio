import { describe, it, expect } from 'vitest'
import {
  FOOD_LOG_LIMITS,
  getDailySnapsQuota,
  shouldRetryWithSonnet,
  getModelForTier,
  modelIdFor,
  type FoodLogTier,
} from './limits'

describe('FOOD_LOG_LIMITS', () => {
  it('free has 2 daily snaps, haiku, no retry', () => {
    expect(FOOD_LOG_LIMITS.free.dailySnaps).toBe(2)
    expect(FOOD_LOG_LIMITS.free.model).toBe('haiku')
    expect(FOOD_LOG_LIMITS.free.retryWithSonnet).toBe(false)
  })

  it('pro has 10 daily snaps, haiku, no retry', () => {
    expect(FOOD_LOG_LIMITS.pro.dailySnaps).toBe(10)
    expect(FOOD_LOG_LIMITS.pro.model).toBe('haiku')
    expect(FOOD_LOG_LIMITS.pro.retryWithSonnet).toBe(false)
  })

  it('master has 30 daily snaps + sonnet retry on parse-error', () => {
    expect(FOOD_LOG_LIMITS.master.dailySnaps).toBe(30)
    expect(FOOD_LOG_LIMITS.master.retryWithSonnet).toBe(true)
  })

  it('helpers return correct values per tier', () => {
    const tiers: FoodLogTier[] = ['free', 'pro', 'master']
    for (const t of tiers) {
      expect(getDailySnapsQuota(t)).toBe(FOOD_LOG_LIMITS[t].dailySnaps)
      expect(shouldRetryWithSonnet(t)).toBe(FOOD_LOG_LIMITS[t].retryWithSonnet)
      expect(getModelForTier(t)).toBe(FOOD_LOG_LIMITS[t].model)
    }
  })

  it('modelIdFor maps to Anthropic model ids', () => {
    expect(modelIdFor('haiku')).toBe('claude-haiku-4-5')
    expect(modelIdFor('sonnet')).toBe('claude-sonnet-4-6')
  })
})
