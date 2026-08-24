import { describe, it, expect } from 'vitest'
import { detectTriggers } from './triggers'
import type { PatientStateForTriggers } from './types'

const baseState: PatientStateForTriggers = {
  patientId: 'p1',
  doctorId: 'd1',
  currentStreak: 5,
  recentHydrationMl: [3000, 3000, 3000],
  waterGoalMl: 3000,
  lastCheckinDate: '2026-05-07',
  todayDate: '2026-05-08',
  lastReview: null,
  recentFirstConsultation: null,
  hasFiredStreakToday: false,
  hasFiredHydrationToday: false,
  hasFiredCheckinGapToday: false,
  hasFiredReviewFollowupToday: false,
  hasFiredPostConsultationToday: false,
}

describe('detectTriggers', () => {
  it('streak_milestone: dispara em 7 / 14 / 30', () => {
    expect(detectTriggers({ ...baseState, currentStreak: 7 })).toContainEqual(
      expect.objectContaining({ type: 'streak_milestone' })
    )
    expect(detectTriggers({ ...baseState, currentStreak: 14 })).toContainEqual(
      expect.objectContaining({ type: 'streak_milestone' })
    )
    expect(detectTriggers({ ...baseState, currentStreak: 30 })).toContainEqual(
      expect.objectContaining({ type: 'streak_milestone' })
    )
  })

  it('streak_milestone: NÃO dispara em dias non-marco', () => {
    expect(detectTriggers({ ...baseState, currentStreak: 5 })).not.toContainEqual(
      expect.objectContaining({ type: 'streak_milestone' })
    )
  })

  it('streak_milestone: idempotência (já disparou hoje)', () => {
    expect(
      detectTriggers({ ...baseState, currentStreak: 7, hasFiredStreakToday: true })
    ).not.toContainEqual(expect.objectContaining({ type: 'streak_milestone' }))
  })

  it('hydration_drop: dispara quando média 3 dias < 50% goal', () => {
    expect(
      detectTriggers({ ...baseState, recentHydrationMl: [1000, 1200, 1100] })
    ).toContainEqual(expect.objectContaining({ type: 'hydration_drop' }))
  })

  it('hydration_drop: NÃO dispara com dados insuficientes', () => {
    expect(
      detectTriggers({ ...baseState, recentHydrationMl: [1000, 1200] })
    ).not.toContainEqual(expect.objectContaining({ type: 'hydration_drop' }))
  })

  it('checkin_gap: dispara quando 3+ dias sem checkin', () => {
    expect(
      detectTriggers({
        ...baseState,
        lastCheckinDate: '2026-05-04',
        todayDate: '2026-05-08',
      })
    ).toContainEqual(expect.objectContaining({ type: 'checkin_gap' }))
  })

  it('checkin_gap: NÃO dispara quando ontem teve checkin', () => {
    expect(
      detectTriggers({
        ...baseState,
        lastCheckinDate: '2026-05-07',
        todayDate: '2026-05-08',
      })
    ).not.toContainEqual(expect.objectContaining({ type: 'checkin_gap' }))
  })

  it('plan_revision_followup: dispara nas 24h após review', () => {
    expect(
      detectTriggers({
        ...baseState,
        lastReview: { date: '2026-05-07', summary: 'Aumentei proteína' },
        todayDate: '2026-05-08',
      })
    ).toContainEqual(expect.objectContaining({ type: 'plan_revision_followup' }))
  })

  it('post_first_consultation: dispara nas 24h após 1ª consulta', () => {
    expect(
      detectTriggers({
        ...baseState,
        recentFirstConsultation: { date: '2026-05-07' },
        todayDate: '2026-05-08',
      })
    ).toContainEqual(expect.objectContaining({ type: 'post_first_consultation' }))
  })
})
