import { describe, it, expect } from 'vitest'
import { computeSectorFill, computeAdherence } from './specimen-mapping'

describe('computeSectorFill', () => {
  it('retorna 1 quando completo', () => {
    expect(computeSectorFill(3, 3)).toBe(1)
  })
  it('retorna 0 quando nada feito', () => {
    expect(computeSectorFill(0, 5)).toBe(0)
  })
  it('clampa em 1 se passar do total', () => {
    expect(computeSectorFill(5, 3)).toBe(1)
  })
  it('retorna 0 se total zero', () => {
    expect(computeSectorFill(2, 0)).toBe(0)
  })
  it('retorna fração intermediária', () => {
    expect(computeSectorFill(2, 4)).toBe(0.5)
  })
})

describe('computeAdherence', () => {
  it('soma ponderada das 4 métricas em 0-100', () => {
    const result = computeAdherence({
      checkinDone: true,
      waterFill: 1,
      trainingFill: 1,
      mealFill: 1,
    })
    expect(result).toBe(100)
  })

  it('zero quando nada feito', () => {
    const result = computeAdherence({
      checkinDone: false,
      waterFill: 0,
      trainingFill: 0,
      mealFill: 0,
    })
    expect(result).toBe(0)
  })

  it('peso igual entre 4 métricas (25 cada)', () => {
    const result = computeAdherence({
      checkinDone: true,
      waterFill: 0,
      trainingFill: 0,
      mealFill: 0,
    })
    expect(result).toBe(25)
  })
})
