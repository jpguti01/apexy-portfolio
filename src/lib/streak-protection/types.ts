export interface StreakSaveEligibility {
  canSave: boolean
  costTokens: number | null
  savesUsedThisMonth: number
  monthlyCap: number
  tokensBalance: number
  reason: 'eligible' | 'no_streak' | 'streak_intact' | 'window_closed' | 'cap_reached' | 'insufficient_tokens'
}
