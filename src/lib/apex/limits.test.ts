import { describe, it, expect } from 'vitest'
import {
  APEX_LIMITS,
  isUnlimited,
  getMessageQuota,
  hasHumanSpecialist,
  currentWeekStart,
} from './limits'

describe('APEX_LIMITS — weekly tier system', () => {
  it('free has 10 weekly messages, no specialist', () => {
    expect(APEX_LIMITS.free.weeklyMessages).toBe(10)
    expect(APEX_LIMITS.free.hasHumanSpecialist).toBe(false)
    expect(APEX_LIMITS.free.model).toBe('haiku')
  })

  it('pro has 30 weekly, no specialist, haiku', () => {
    expect(APEX_LIMITS.pro.weeklyMessages).toBe(30)
    expect(APEX_LIMITS.pro.hasHumanSpecialist).toBe(false)
    expect(APEX_LIMITS.pro.model).toBe('haiku')
  })

  it('master has same 30 weekly as pro + specialist + sonnet', () => {
    expect(APEX_LIMITS.master.weeklyMessages).toBe(30)
    expect(APEX_LIMITS.master.hasHumanSpecialist).toBe(true)
    expect(APEX_LIMITS.master.model).toBe('sonnet')
  })

  it('isUnlimited returns false for all tiers (master is finite weekly)', () => {
    expect(isUnlimited('free')).toBe(false)
    expect(isUnlimited('pro')).toBe(false)
    expect(isUnlimited('master')).toBe(false)
  })

  it('getMessageQuota returns weeklyMessages', () => {
    expect(getMessageQuota('free')).toBe(10)
    expect(getMessageQuota('pro')).toBe(30)
    expect(getMessageQuota('master')).toBe(30)
  })

  it('hasHumanSpecialist returns flag', () => {
    expect(hasHumanSpecialist('free')).toBe(false)
    expect(hasHumanSpecialist('pro')).toBe(false)
    expect(hasHumanSpecialist('master')).toBe(true)
  })

  it('preserves dailyMessages for backward-compat during migration', () => {
    expect(APEX_LIMITS.free.dailyMessages).toBeGreaterThan(0)
    expect(APEX_LIMITS.pro.dailyMessages).toBeGreaterThan(0)
    expect(APEX_LIMITS.master.dailyMessages).toBe(Number.POSITIVE_INFINITY)
  })
})

describe('currentWeekStart', () => {
  it('returns Monday for any day in the week', () => {
    // Monday 2026-04-20
    expect(currentWeekStart(new Date('2026-04-20T15:00:00Z'))).toBe('2026-04-20')
    // Wednesday 2026-04-22
    expect(currentWeekStart(new Date('2026-04-22T15:00:00Z'))).toBe('2026-04-20')
    // Sunday 2026-04-26
    expect(currentWeekStart(new Date('2026-04-26T15:00:00Z'))).toBe('2026-04-20')
  })

  it('returns ISO date string format YYYY-MM-DD', () => {
    const result = currentWeekStart(new Date('2026-04-22T12:00:00Z'))
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
