import { describe, it, expect } from 'vitest'
import {
  TEMPLATE_BOOTSTRAP_THRESHOLD,
  REGEN_COOLDOWN_DAYS,
  REGEN_BANNER_AFTER_DAYS,
  canRegenerate,
  daysUntilRegenAllowed,
  shouldShowRegenBanner,
} from './policy'

describe('policy constants', () => {
  it('TEMPLATE_BOOTSTRAP_THRESHOLD = 50', () => {
    expect(TEMPLATE_BOOTSTRAP_THRESHOLD).toBe(50)
  })
  it('REGEN_COOLDOWN_DAYS pro=45 master=0', () => {
    expect(REGEN_COOLDOWN_DAYS.pro).toBe(45)
    expect(REGEN_COOLDOWN_DAYS.master).toBe(0)
  })
  it('REGEN_BANNER_AFTER_DAYS pro=50 master=45', () => {
    expect(REGEN_BANNER_AFTER_DAYS.pro).toBe(50)
    expect(REGEN_BANNER_AFTER_DAYS.master).toBe(45)
  })
})

describe('canRegenerate', () => {
  it('free returns false', () => {
    expect(canRegenerate('free', null)).toBe(false)
    expect(canRegenerate('free', new Date())).toBe(false)
  })
  it('master always true', () => {
    expect(canRegenerate('master', null)).toBe(true)
    expect(canRegenerate('master', new Date())).toBe(true)
  })
  it('pro: true when last regen null', () => {
    expect(canRegenerate('pro', null)).toBe(true)
  })
  it('pro: false when within cooldown', () => {
    const tenDaysAgo = new Date(Date.now() - 10 * 24 * 3600 * 1000)
    expect(canRegenerate('pro', tenDaysAgo)).toBe(false)
  })
  it('pro: true after cooldown', () => {
    const fiftyDaysAgo = new Date(Date.now() - 50 * 24 * 3600 * 1000)
    expect(canRegenerate('pro', fiftyDaysAgo)).toBe(true)
  })
})

describe('daysUntilRegenAllowed', () => {
  it('returns 0 when canRegenerate true', () => {
    expect(daysUntilRegenAllowed('master', new Date())).toBe(0)
    expect(daysUntilRegenAllowed('pro', null)).toBe(0)
  })
  it('returns positive days for pro within cooldown', () => {
    const tenDaysAgo = new Date(Date.now() - 10 * 24 * 3600 * 1000)
    expect(daysUntilRegenAllowed('pro', tenDaysAgo)).toBe(35)
  })
})

describe('shouldShowRegenBanner', () => {
  it('free: never', () => {
    expect(shouldShowRegenBanner('free', null)).toBe(false)
    const old = new Date(Date.now() - 100 * 24 * 3600 * 1000)
    expect(shouldShowRegenBanner('free', old)).toBe(false)
  })
  it('pro: only after 50 days', () => {
    const fortyDaysAgo = new Date(Date.now() - 40 * 24 * 3600 * 1000)
    expect(shouldShowRegenBanner('pro', fortyDaysAgo)).toBe(false)
    const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 3600 * 1000)
    expect(shouldShowRegenBanner('pro', sixtyDaysAgo)).toBe(true)
  })
  it('master: only after 45 days', () => {
    const fortyDaysAgo = new Date(Date.now() - 40 * 24 * 3600 * 1000)
    expect(shouldShowRegenBanner('master', fortyDaysAgo)).toBe(false)
    const fiftyDaysAgo = new Date(Date.now() - 50 * 24 * 3600 * 1000)
    expect(shouldShowRegenBanner('master', fiftyDaysAgo)).toBe(true)
  })
})
