import { describe, it, expect } from 'vitest'
import { detectCelebrations } from './celebration-triggers'

const baseInput = {
  currentStreakDays: 5,
  bestStreakDays: 5,
  todayCheckinDone: false,
  todayDayOfWeek: 3,
  recentCheckinDates: ['2026-05-04', '2026-05-05', '2026-05-06', '2026-05-07'],
  todayDate: '2026-05-08',
}

describe('detectCelebrations', () => {
  it('streak_record: true quando current bate best (e current > 0)', () => {
    const r = detectCelebrations({ ...baseInput, currentStreakDays: 7, bestStreakDays: 7 })
    expect(r.streakRecord).toBe(true)
  })

  it('streak_record: false quando current < best', () => {
    const r = detectCelebrations({ ...baseInput, currentStreakDays: 5, bestStreakDays: 10 })
    expect(r.streakRecord).toBe(false)
  })

  it('streak_record: false quando streak = 0', () => {
    const r = detectCelebrations({ ...baseInput, currentStreakDays: 0, bestStreakDays: 0 })
    expect(r.streakRecord).toBe(false)
  })

  it('first_checkin_of_week: true se monday e checkin feito hoje sem outros checkins na mesma semana ISO', () => {
    const r = detectCelebrations({
      ...baseInput,
      todayCheckinDone: true,
      todayDayOfWeek: 1,
      todayDate: '2026-05-04',
      recentCheckinDates: ['2026-04-30', '2026-05-01', '2026-05-02', '2026-05-04'],
    })
    expect(r.firstCheckinOfWeek).toBe(true)
  })

  it('first_checkin_of_week: false se checkin não feito hoje', () => {
    const r = detectCelebrations({
      ...baseInput,
      todayCheckinDone: false,
      todayDayOfWeek: 1,
      todayDate: '2026-05-04',
    })
    expect(r.firstCheckinOfWeek).toBe(false)
  })

  it('first_checkin_of_week: false se já tem checkin em outro dia desta semana', () => {
    const r = detectCelebrations({
      ...baseInput,
      todayCheckinDone: true,
      todayDayOfWeek: 3,
      todayDate: '2026-05-07',
      recentCheckinDates: ['2026-05-05', '2026-05-06', '2026-05-07'],
    })
    expect(r.firstCheckinOfWeek).toBe(false)
  })

  it('first_checkin_of_week: true em terça se foi 1º checkin (não fez segunda)', () => {
    const r = detectCelebrations({
      ...baseInput,
      todayCheckinDone: true,
      todayDayOfWeek: 2,
      todayDate: '2026-05-05',
      recentCheckinDates: ['2026-05-02', '2026-05-05'],
    })
    expect(r.firstCheckinOfWeek).toBe(true)
  })
})
