import type { PushEligibilityInput, PushEligibilityResult } from './types'

export const MAX_PUSHES_PER_DAY = 2
export const QUIET_START_HOUR = 22
export const QUIET_END_HOUR = 7

export function isPushEligible(input: PushEligibilityInput): PushEligibilityResult {
  if (!input.optIn) return { ok: false, reason: 'opt_out' }
  if (!input.triggerEnabled) return { ok: false, reason: 'trigger_disabled' }

  if (input.hourOfDay >= QUIET_START_HOUR || input.hourOfDay < QUIET_END_HOUR) {
    return { ok: false, reason: 'quiet_hours' }
  }

  if (input.dispatchedTodayCount >= MAX_PUSHES_PER_DAY) {
    return { ok: false, reason: 'cap_reached' }
  }

  return { ok: true }
}
