import type { StreakSaveEligibility } from './types'
import { computeSaveCost, MONTHLY_SAVE_CAP } from './pricing'

interface EligibilityInput {
  streakDays: number
  lastCheckinDate: string | null
  todayDate: string
  hourOfDay: number
  savesUsedThisMonth: number
  tokensBalance: number
}

function isYesterday(today: string, candidate: string): boolean {
  const t = new Date(today + 'T12:00:00')
  const c = new Date(candidate + 'T12:00:00')
  const diffMs = t.getTime() - c.getTime()
  const diffDays = Math.round(diffMs / 86400000)
  return diffDays === 1
}

export function computeEligibility(input: EligibilityInput): StreakSaveEligibility {
  const cost = computeSaveCost(input.savesUsedThisMonth)
  const base = {
    costTokens: cost,
    savesUsedThisMonth: input.savesUsedThisMonth,
    monthlyCap: MONTHLY_SAVE_CAP,
    tokensBalance: input.tokensBalance,
  }

  if (input.streakDays <= 0) {
    return { ...base, canSave: false, reason: 'no_streak' }
  }

  if (input.lastCheckinDate === input.todayDate) {
    return { ...base, canSave: false, reason: 'streak_intact' }
  }

  if (input.lastCheckinDate === null || !isYesterday(input.todayDate, input.lastCheckinDate)) {
    return { ...base, canSave: false, reason: 'window_closed' }
  }

  if (input.hourOfDay >= 12) {
    return { ...base, canSave: false, reason: 'window_closed' }
  }

  if (input.savesUsedThisMonth >= MONTHLY_SAVE_CAP) {
    return { ...base, canSave: false, reason: 'cap_reached' }
  }

  if (input.tokensBalance < cost) {
    return { ...base, canSave: false, reason: 'insufficient_tokens' }
  }

  return { ...base, canSave: true, reason: 'eligible' }
}
