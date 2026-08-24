import { describe, it, expect } from 'vitest'
import { evaluatePredicate } from './predicate'

const baseState = {
  waterMl: 0,
  sectorsDone: 0,
  mealsDone: 0,
  workoutDoneToday: false,
  checkinDoneToday: false,
}

describe('evaluatePredicate', () => {
  it('water_ml_min: true when waterMl >= value', () => {
    expect(evaluatePredicate({ kind: 'water_ml_min', value: 3000 }, { ...baseState, waterMl: 3000 })).toBe(true)
    expect(evaluatePredicate({ kind: 'water_ml_min', value: 3000 }, { ...baseState, waterMl: 2999 })).toBe(false)
    expect(evaluatePredicate({ kind: 'water_ml_min', value: 3000 }, { ...baseState, waterMl: 5000 })).toBe(true)
  })

  it('sectors_done_min: true when sectorsDone >= value', () => {
    expect(evaluatePredicate({ kind: 'sectors_done_min', value: 3 }, { ...baseState, sectorsDone: 3 })).toBe(true)
    expect(evaluatePredicate({ kind: 'sectors_done_min', value: 3 }, { ...baseState, sectorsDone: 2 })).toBe(false)
    expect(evaluatePredicate({ kind: 'sectors_done_min', value: 4 }, { ...baseState, sectorsDone: 4 })).toBe(true)
  })

  it('meals_done_min: true when mealsDone >= value', () => {
    expect(evaluatePredicate({ kind: 'meals_done_min', value: 3 }, { ...baseState, mealsDone: 3 })).toBe(true)
    expect(evaluatePredicate({ kind: 'meals_done_min', value: 3 }, { ...baseState, mealsDone: 2 })).toBe(false)
  })

  it('workout_done_today: true when workoutDoneToday', () => {
    expect(evaluatePredicate({ kind: 'workout_done_today' }, { ...baseState, workoutDoneToday: true })).toBe(true)
    expect(evaluatePredicate({ kind: 'workout_done_today' }, baseState)).toBe(false)
  })

  it('checkin_done_today: true when checkinDoneToday', () => {
    expect(evaluatePredicate({ kind: 'checkin_done_today' }, { ...baseState, checkinDoneToday: true })).toBe(true)
    expect(evaluatePredicate({ kind: 'checkin_done_today' }, baseState)).toBe(false)
  })

  it('unknown predicate: returns false (graceful)', () => {
    expect(evaluatePredicate({ kind: 'made_up' as any, value: 1 } as any, baseState)).toBe(false)
  })
})
