import { describe, expect, it } from 'vitest'
import { computeDailyProgress } from './progress'

describe('computeDailyProgress', () => {
  it('treats workout progress as a daily completion, not weekly fraction', () => {
    const progress = computeDailyProgress({
      hasCheckin: true,
      trained: true,
      workoutsDone: 2,
      workoutsTotal: 6,
      mealsDone: 0,
      mealsTotal: 5,
      waterMl: 3000,
      waterGoalMl: 3000,
    })

    expect(progress.workoutPct).toBe(1)
    expect(progress.overallPct).toBe(0.75)
  })

  it('keeps workout progress at zero when there is no workout today', () => {
    const progress = computeDailyProgress({
      hasCheckin: false,
      trained: false,
      workoutsDone: 0,
      workoutsTotal: 6,
      mealsDone: 0,
      mealsTotal: 5,
      waterMl: 0,
      waterGoalMl: 3000,
    })

    expect(progress.workoutPct).toBe(0)
    expect(progress.overallPct).toBe(0)
  })
})
