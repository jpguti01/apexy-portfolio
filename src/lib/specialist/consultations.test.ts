import { describe, it, expect } from 'vitest'
import { computeQuotaUpdate } from './consultations'

describe('computeQuotaUpdate', () => {
  it('reseta count quando mês muda', () => {
    const result = computeQuotaUpdate({ usedCount: 1, quotaMonth: '2026-04', now: new Date('2026-05-15') })
    expect(result).toEqual({ usedCount: 1, quotaMonth: '2026-05' })
  })

  it('incrementa quando mês é o mesmo', () => {
    const result = computeQuotaUpdate({ usedCount: 0, quotaMonth: '2026-05', now: new Date('2026-05-15') })
    expect(result).toEqual({ usedCount: 1, quotaMonth: '2026-05' })
  })

  it('inicia do zero quando quotaMonth é null', () => {
    const result = computeQuotaUpdate({ usedCount: 0, quotaMonth: null, now: new Date('2026-05-15') })
    expect(result).toEqual({ usedCount: 1, quotaMonth: '2026-05' })
  })
})
