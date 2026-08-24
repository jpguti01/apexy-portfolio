import { describe, expect, it } from 'vitest'
import {
  addDaysToDateString,
  buildAppointmentReminderBody,
  getZonedDateString,
  getZonedMinuteOfDay,
  isRemindableAppointmentStatus,
  minutesUntilLocalSlot,
  shouldSendAppointmentReminder,
} from './appointment-reminder'

describe('appointment reminder helpers', () => {
  it('detects remindable appointment statuses', () => {
    expect(isRemindableAppointmentStatus('confirmed')).toBe(true)
    expect(isRemindableAppointmentStatus('pre_reservado')).toBe(true)
    expect(isRemindableAppointmentStatus('aguardando_pagamento')).toBe(true)
    expect(isRemindableAppointmentStatus('cancelled')).toBe(false)
  })

  it('computes local minutes until a slot across days', () => {
    expect(minutesUntilLocalSlot('2026-08-11', '12:15:00', '2026-08-11', 12 * 60)).toBe(15)
    expect(minutesUntilLocalSlot('2026-08-12', '00:05:00', '2026-08-11', 23 * 60 + 55)).toBe(10)
    expect(minutesUntilLocalSlot('2026-08-11', '11:59:00', '2026-08-11', 12 * 60)).toBe(-1)
  })

  it('keeps the reminder window tight', () => {
    expect(shouldSendAppointmentReminder(0)).toBe(true)
    expect(shouldSendAppointmentReminder(15)).toBe(true)
    expect(shouldSendAppointmentReminder(16)).toBe(false)
    expect(shouldSendAppointmentReminder(-1)).toBe(false)
  })

  it('formats Sao Paulo local calendar values', () => {
    const utc = new Date('2026-08-11T15:27:00.000Z')
    expect(getZonedDateString(utc, 'America/Sao_Paulo')).toBe('2026-08-11')
    expect(getZonedMinuteOfDay(utc, 'America/Sao_Paulo')).toBe(12 * 60 + 27)
    expect(addDaysToDateString('2026-08-11', 1)).toBe('2026-08-12')
  })

  it('builds an actionable specialist message', () => {
    expect(buildAppointmentReminderBody({
      patientName: 'Ana',
      time: '16:00',
      status: 'confirmed',
      appointmentType: 'retorno',
    })).toContain('Ana tem horario de retorno confirmado as 16:00')
  })
})
