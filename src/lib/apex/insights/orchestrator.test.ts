import { describe, it, expect } from 'vitest'
import { resolveSectorsPending } from './orchestrator'

describe('resolveSectorsPending', () => {
  it('retorna lista vazia quando todos completos', () => {
    expect(resolveSectorsPending({ checkin: 1, water: 1, training: 1, meal: 1 })).toEqual([])
  })

  it('retorna nomes pt-BR dos pendentes', () => {
    expect(resolveSectorsPending({ checkin: 0, water: 0.5, training: 0, meal: 1 })).toEqual([
      'check-in', 'hidratação', 'treino',
    ])
  })

  it('completo se água>=80%', () => {
    expect(resolveSectorsPending({ checkin: 1, water: 0.85, training: 1, meal: 1 })).toEqual([])
  })
})
