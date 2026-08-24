export type TriggerType =
  | 'streak_milestone'
  | 'hydration_drop'
  | 'checkin_gap'
  | 'plan_revision_followup'
  | 'post_first_consultation'
  | 'manual'

export type MessageStatus = 'draft' | 'approved' | 'sent' | 'seen' | 'dismissed'

export interface TriggerPayload {
  streak?: number
  averageWaterMl?: number
  daysObserved?: number
  daysWithoutCheckin?: number
  reviewSummary?: string
  consultationDate?: string
}

export interface DetectedTrigger {
  type: TriggerType
  patientId: string
  doctorId: string
  payload: TriggerPayload
}

export interface PatientStateForTriggers {
  patientId: string
  doctorId: string
  currentStreak: number
  recentHydrationMl: number[]
  waterGoalMl: number
  lastCheckinDate: string | null
  todayDate: string
  lastReview: { date: string; summary: string } | null
  recentFirstConsultation: { date: string } | null
  hasFiredStreakToday: boolean
  hasFiredHydrationToday: boolean
  hasFiredCheckinGapToday: boolean
  hasFiredReviewFollowupToday: boolean
  hasFiredPostConsultationToday: boolean
}
