import { describe, it, expect } from 'vitest'
import { isPushEligible, MAX_PUSHES_PER_DAY, QUIET_START_HOUR, QUIET_END_HOUR } from './eligibility'

const baseInput = {
  optIn: true,
  triggerEnabled: true,
  hourOfDay: 14,
  dispatchedTodayCount: 0,
}

describe('isPushEligible', () => {
  it('ok quando todas as condições atendidas', () => {
    expect(isPushEligible(baseInput)).toEqual({ ok: true })
  })

  it('opt_out quando optIn=false', () => {
    expect(isPushEligible({ ...baseInput, optIn: false })).toEqual({ ok: false, reason: 'opt_out' })
  })

  it('trigger_disabled quando sub-toggle off', () => {
    expect(isPushEligible({ ...baseInput, triggerEnabled: false })).toEqual({ ok: false, reason: 'trigger_disabled' })
  })

  it('quiet_hours quando 22h-7h', () => {
    expect(isPushEligible({ ...baseInput, hourOfDay: 22 })).toEqual({ ok: false, reason: 'quiet_hours' })
    expect(isPushEligible({ ...baseInput, hourOfDay: 23 })).toEqual({ ok: false, reason: 'quiet_hours' })
    expect(isPushEligible({ ...baseInput, hourOfDay: 0 })).toEqual({ ok: false, reason: 'quiet_hours' })
    expect(isPushEligible({ ...baseInput, hourOfDay: 6 })).toEqual({ ok: false, reason: 'quiet_hours' })
    expect(isPushEligible({ ...baseInput, hourOfDay: 7 })).toEqual({ ok: true })
    expect(isPushEligible({ ...baseInput, hourOfDay: 21 })).toEqual({ ok: true })
  })

  it('cap_reached quando dispatchedTodayCount >= 2', () => {
    expect(isPushEligible({ ...baseInput, dispatchedTodayCount: 2 })).toEqual({ ok: false, reason: 'cap_reached' })
    expect(isPushEligible({ ...baseInput, dispatchedTodayCount: 5 })).toEqual({ ok: false, reason: 'cap_reached' })
  })

  it('constants', () => {
    expect(MAX_PUSHES_PER_DAY).toBe(2)
    expect(QUIET_START_HOUR).toBe(22)
    expect(QUIET_END_HOUR).toBe(7)
  })
})
