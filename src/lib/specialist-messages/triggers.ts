import type { DetectedTrigger, PatientStateForTriggers } from './types'

const STREAK_MILESTONES = [7, 14, 30]
const CHECKIN_GAP_DAYS = 3

function daysBetween(later: string, earlier: string): number {
  const l = new Date(later + 'T12:00:00')
  const e = new Date(earlier + 'T12:00:00')
  return Math.round((l.getTime() - e.getTime()) / 86400000)
}

export function detectTriggers(state: PatientStateForTriggers): DetectedTrigger[] {
  const out: DetectedTrigger[] = []
  const base = { patientId: state.patientId, doctorId: state.doctorId }

  if (
    !state.hasFiredStreakToday &&
    STREAK_MILESTONES.includes(state.currentStreak)
  ) {
    out.push({
      ...base,
      type: 'streak_milestone',
      payload: { streak: state.currentStreak },
    })
  }

  if (
    !state.hasFiredHydrationToday &&
    state.recentHydrationMl.length === 3
  ) {
    const avg = state.recentHydrationMl.reduce((a, b) => a + b, 0) / 3
    if (avg < state.waterGoalMl * 0.5) {
      out.push({
        ...base,
        type: 'hydration_drop',
        payload: { averageWaterMl: Math.round(avg), daysObserved: 3 },
      })
    }
  }

  if (!state.hasFiredCheckinGapToday) {
    const gap = state.lastCheckinDate
      ? daysBetween(state.todayDate, state.lastCheckinDate)
      : Infinity
    if (gap >= CHECKIN_GAP_DAYS) {
      out.push({
        ...base,
        type: 'checkin_gap',
        payload: { daysWithoutCheckin: Number.isFinite(gap) ? gap : 999 },
      })
    }
  }

  if (!state.hasFiredReviewFollowupToday && state.lastReview) {
    const days = daysBetween(state.todayDate, state.lastReview.date)
    if (days >= 0 && days <= 1) {
      out.push({
        ...base,
        type: 'plan_revision_followup',
        payload: { reviewSummary: state.lastReview.summary },
      })
    }
  }

  if (!state.hasFiredPostConsultationToday && state.recentFirstConsultation) {
    const days = daysBetween(state.todayDate, state.recentFirstConsultation.date)
    if (days >= 0 && days <= 1) {
      out.push({
        ...base,
        type: 'post_first_consultation',
        payload: { consultationDate: state.recentFirstConsultation.date },
      })
    }
  }

  return out
}
