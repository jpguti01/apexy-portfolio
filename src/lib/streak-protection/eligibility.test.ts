import { describe, it, expect } from 'vitest'
import { computeEligibility } from './eligibility'

const baseInput = {
  streakDays: 5,
  lastCheckinDate: '2026-05-07',
  todayDate: '2026-05-08',
  hourOfDay: 9,
  savesUsedThisMonth: 0,
  tokensBalance: 100,
}

describe('computeEligibility', () => {
  it('eligible quando todas as condições atendidas', () => {
    const r = computeEligibility(baseInput)
    expect(r.canSave).toBe(true)
    expect(r.costTokens).toBe(20)
    expect(r.reason).toBe('eligible')
  })

  it('no_streak quando streak = 0', () => {
    const r = computeEligibility({ ...baseInput, streakDays: 0 })
    expect(r.canSave).toBe(false)
    expect(r.reason).toBe('no_streak')
  })

  it('streak_intact quando lastCheckinDate é hoje', () => {
    const r = computeEligibility({ ...baseInput, lastCheckinDate: '2026-05-08' })
    expect(r.canSave).toBe(false)
    expect(r.reason).toBe('streak_intact')
  })

  it('window_closed quando hora >= 12h', () => {
    const r = computeEligibility({ ...baseInput, hourOfDay: 12 })
    expect(r.canSave).toBe(false)
    expect(r.reason).toBe('window_closed')
    const r2 = computeEligibility({ ...baseInput, hourOfDay: 18 })
    expect(r2.reason).toBe('window_closed')
  })

  it('window_closed quando lastCheckinDate é mais antigo que ontem', () => {
    const r = computeEligibility({ ...baseInput, lastCheckinDate: '2026-05-05' })
    expect(r.canSave).toBe(false)
    expect(r.reason).toBe('window_closed')
  })

  it('cap_reached quando savesUsedThisMonth >= 2', () => {
    const r = computeEligibility({ ...baseInput, savesUsedThisMonth: 2 })
    expect(r.canSave).toBe(false)
    expect(r.reason).toBe('cap_reached')
  })

  it('insufficient_tokens quando saldo < custo', () => {
    const r = computeEligibility({ ...baseInput, tokensBalance: 10 })
    expect(r.canSave).toBe(false)
    expect(r.reason).toBe('insufficient_tokens')
    expect(r.costTokens).toBe(20)
  })

  it('2ª save do mês custa 40 tokens', () => {
    const r = computeEligibility({ ...baseInput, savesUsedThisMonth: 1 })
    expect(r.canSave).toBe(true)
    expect(r.costTokens).toBe(40)
  })
})
