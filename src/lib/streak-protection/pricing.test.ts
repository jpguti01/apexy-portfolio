import { describe, it, expect } from 'vitest'
import { computeSaveCost, MONTHLY_SAVE_CAP } from './pricing'

describe('computeSaveCost', () => {
  it('1ª save do mês = 20 tokens', () => {
    expect(computeSaveCost(0)).toBe(20)
  })
  it('2ª save do mês = 40 tokens', () => {
    expect(computeSaveCost(1)).toBe(40)
  })
  it('3ª+ save = 80 tokens', () => {
    expect(computeSaveCost(2)).toBe(80)
    expect(computeSaveCost(5)).toBe(80)
  })
})

describe('MONTHLY_SAVE_CAP', () => {
  it('é 2', () => {
    expect(MONTHLY_SAVE_CAP).toBe(2)
  })
})
