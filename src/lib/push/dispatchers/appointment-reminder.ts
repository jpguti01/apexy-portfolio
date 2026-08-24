import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import { APPOINTMENT_REMINDER_NOTIFICATION_TYPE } from '@/lib/doctor/appointment-reminder-notifications'
import { untyped } from '@/lib/supabase/untyped'
import { sendPushToUser } from '../send'

export const APPOINTMENT_REMINDER_LEAD_MINUTES = 15
export const APPOINTMENT_REMINDER_TIME_ZONE = 'America/Sao_Paulo'

const REMINDABLE_APPOINTMENT_STATUSES = [
  'confirmed',
  'pre_reservado',
  'aguardando_pagamento',
] as const

type RemindableAppointmentStatus = (typeof REMINDABLE_APPOINTMENT_STATUSES)[number]

interface AppointmentReminderRow {
  id: string
  type: string
  status: string
  doctor_id: string
  available_slots: Related<{
    date: string
    time: string
    duration_min: number
  }>
  doctors: Related<{
    profile_id: string
    profiles: Related<{
      id: string
      user_id: string | null
      name: string | null
      push_opt_in: boolean
      push_appointment_reminder_enabled: boolean
    }>
  }>
  patients: Related<{
    id: string
    profiles: Related<{
      id: string
      name: string | null
    }>
  }>
}

type Related<T> = T | T[] | null

interface DispatchAppointmentReminderOptions {
  now?: Date
  leadMinutes?: number
  doctorId?: string
}

interface DispatchAppointmentReminderResult {
  scanned: number
  due: number
  inAppCreated: number
  pushSent: number
  pushSkipped: number
  skipped: number
}

export function isRemindableAppointmentStatus(status: string | null | undefined): status is RemindableAppointmentStatus {
  return REMINDABLE_APPOINTMENT_STATUSES.includes(status as RemindableAppointmentStatus)
}

export function getZonedDateString(date: Date, timeZone = APPOINTMENT_REMINDER_TIME_ZONE): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  return `${part(parts, 'year')}-${part(parts, 'month')}-${part(parts, 'day')}`
}

export function getZonedMinuteOfDay(date: Date, timeZone = APPOINTMENT_REMINDER_TIME_ZONE): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  return Number(part(parts, 'hour')) * 60 + Number(part(parts, 'minute'))
}

export function addDaysToDateString(date: string, days: number): string {
  const utc = dateStringToUtcMs(date)
  const next = new Date(utc + days * 24 * 60 * 60 * 1000)
  return next.toISOString().slice(0, 10)
}

export function minutesUntilLocalSlot(
  slotDate: string,
  slotTime: string,
  currentDate: string,
  currentMinuteOfDay: number,
): number {
  const dayDelta = Math.round((dateStringToUtcMs(slotDate) - dateStringToUtcMs(currentDate)) / 86_400_000)
  return dayDelta * 1440 + timeToMinutes(slotTime) - currentMinuteOfDay
}

export function shouldSendAppointmentReminder(minutesUntil: number, leadMinutes = APPOINTMENT_REMINDER_LEAD_MINUTES): boolean {
  return Number.isFinite(minutesUntil) && minutesUntil >= 0 && minutesUntil <= leadMinutes
}

export function buildAppointmentReminderBody(input: {
  patientName: string
  time: string
  status: string
  appointmentType: string
}): string {
  const statusLabel = input.status === 'confirmed' ? 'confirmado' : 'pendente'
  const typeLabel = formatAppointmentType(input.appointmentType)
  return `${input.patientName} tem horario de ${typeLabel} ${statusLabel} as ${input.time}. Abra a agenda para preparar a sessao.`
}

export async function dispatchAppointmentReminders(
  supabaseAdmin: SupabaseClient<Database>,
  options: DispatchAppointmentReminderOptions = {},
): Promise<DispatchAppointmentReminderResult> {
  const now = options.now ?? new Date()
  const leadMinutes = options.leadMinutes ?? APPOINTMENT_REMINDER_LEAD_MINUTES
  const currentDate = getZonedDateString(now)
  const nextDate = addDaysToDateString(currentDate, 1)
  const currentMinute = getZonedMinuteOfDay(now)
  const sbAny = untyped(supabaseAdmin)

  let query = sbAny
    .from('appointments')
    .select(`
      id,
      type,
      status,
      doctor_id,
      available_slots!inner(date, time, duration_min),
      doctors!appointments_doctor_id_fkey(
        profile_id,
        profiles!doctors_profile_id_fkey(
          id,
          user_id,
          name,
          push_opt_in,
          push_appointment_reminder_enabled
        )
      ),
      patients!appointments_patient_id_fkey(
        id,
        profiles!patients_profile_id_fkey(id, name)
      )
    `)
    .in('status', [...REMINDABLE_APPOINTMENT_STATUSES])
    .gte('available_slots.date', currentDate)
    .lte('available_slots.date', nextDate)

  if (options.doctorId) query = query.eq('doctor_id', options.doctorId)

  const { data, error } = await query

  if (error) throw new Error(`appointment_reminders_query_failed: ${error.message}`)

  const rows = (data ?? []) as AppointmentReminderRow[]
  let due = 0
  let inAppCreated = 0
  let pushSent = 0
  let pushSkipped = 0
  let skipped = 0
  const appChannelCache = new Map<string, boolean>()

  for (const row of rows) {
    const slot = first(row.available_slots)
    if (!slot || !isRemindableAppointmentStatus(row.status)) {
      skipped++
      continue
    }

    const minutesUntil = minutesUntilLocalSlot(slot.date, slot.time, currentDate, currentMinute)
    if (!shouldSendAppointmentReminder(minutesUntil, leadMinutes)) continue
    due++

    const doctor = first(row.doctors)
    const doctorProfile = first(doctor?.profiles ?? null)
    const patient = first(row.patients)
    const patientProfile = first(patient?.profiles ?? null)

    if (!doctorProfile?.id || !patientProfile?.id) {
      skipped++
      continue
    }

    if (doctorProfile.push_appointment_reminder_enabled === false) {
      skipped++
      continue
    }

    const appChannelEnabled = await getAppChannelEnabled(sbAny, appChannelCache, row.doctor_id)
    if (!appChannelEnabled) {
      skipped++
      continue
    }

    const { data: existing } = await sbAny
      .from('notifications')
      .select('id')
      .eq('recipient_id', doctorProfile.id)
      .eq('type', APPOINTMENT_REMINDER_NOTIFICATION_TYPE)
      .eq('target_type', 'appointment')
      .eq('target_id', row.id)
      .maybeSingle()

    if ((existing as { id?: string } | null)?.id) {
      skipped++
      continue
    }

    const time = slot.time.slice(0, 5)
    const patientName = patientProfile.name ?? 'Paciente'
    const body = buildAppointmentReminderBody({
      patientName,
      time,
      status: row.status,
      appointmentType: row.type,
    })

    const { error: insertError } = await sbAny.from('notifications').insert({
      recipient_id: doctorProfile.id,
      actor_id: patientProfile.id,
      type: APPOINTMENT_REMINDER_NOTIFICATION_TYPE,
      target_type: 'appointment',
      target_id: row.id,
    })

    if (insertError) {
      if (insertError.code === '23505') {
        skipped++
        continue
      }
      throw new Error(`appointment_reminder_insert_failed: ${insertError.message}`)
    }

    inAppCreated++

    if (!doctorProfile.user_id || !doctorProfile.push_opt_in) {
      pushSkipped++
      continue
    }

    try {
      const push = await sendPushToUser(supabaseAdmin, {
        userId: doctorProfile.user_id,
        triggerType: 'appointment_reminder',
        payload: {
          title: `Consulta em ${Math.max(1, minutesUntil)} min`,
          body,
          click_action: '/agenda',
          tag: `appointment_reminder_${row.id}`,
        },
      })
      if (push.sent > 0) pushSent++
      else pushSkipped++
    } catch (err) {
      console.error('[push] appointment reminder failed', err)
      pushSkipped++
    }
  }

  return {
    scanned: rows.length,
    due,
    inAppCreated,
    pushSent,
    pushSkipped,
    skipped,
  }
}

async function getAppChannelEnabled(
  sbAny: ReturnType<typeof untyped>,
  cache: Map<string, boolean>,
  doctorId: string,
): Promise<boolean> {
  const cached = cache.get(doctorId)
  if (typeof cached === 'boolean') return cached

  const { data } = await sbAny
    .from('doctor_settings')
    .select('notify_channel_app')
    .eq('doctor_id', doctorId)
    .maybeSingle()

  const enabled = (data as { notify_channel_app?: boolean } | null)?.notify_channel_app !== false
  cache.set(doctorId, enabled)
  return enabled
}

function first<T>(value: Related<T> | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

function part(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): string {
  return parts.find((item) => item.type === type)?.value ?? '00'
}

function dateStringToUtcMs(date: string): number {
  const [year, month, day] = date.split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}

function timeToMinutes(time: string): number {
  const [hour, minute] = time.slice(0, 5).split(':').map(Number)
  return hour * 60 + minute
}

function formatAppointmentType(type: string): string {
  if (type === 'primeira_consulta') return 'primeira consulta'
  if (type === 'retorno') return 'retorno'
  if (type === 'reagendamento') return 'reagendamento'
  return 'consulta'
}
