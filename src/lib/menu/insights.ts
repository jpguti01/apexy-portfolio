import type { SupabaseClient } from '@supabase/supabase-js'

export interface WeightInsight {
  currentKg: number
  startKg: number
  targetKg: number | null
  targetDate: string | null
  deltaTotal: number          // current - start (kg)
  deltaWeek: number | null    // current - last week (kg)
  progressPct: number | null  // 0..1 toward target (null if no target)
  daysToTarget: number | null
  trend: Array<{ date: string; weight: number }> // last 30 entries (oldest -> newest)
}

export interface NextAppointment {
  id: string
  date: string                // YYYY-MM-DD
  time: string                // HH:MM
  type: 'primeira_consulta' | 'retorno' | 'reagendamento'
  status: 'pre_reservado' | 'aguardando_pagamento' | 'confirmed'
  doctorName: string
  doctorSpecialty: string | null
  doctorSlug: string | null
}

export interface BodyCompositionInsight {
  recordedAt: string
  bodyFatPct: number | null
  muscleMassKg: number | null
  visceralFatLevel: number | null
  deltas: {
    bodyFatPct: number | null
    muscleMassKg: number | null
    visceralFatLevel: number | null
  }
}

export async function getWeightInsight(
  sb: SupabaseClient,
  patientId: string,
  targetWeightKg: number | null,
  targetDate: string | null
): Promise<WeightInsight | null> {
  const { data } = await sb
    .from('daily_checkins')
    .select('date, weight_kg')
    .eq('patient_id', patientId)
    .not('weight_kg', 'is', null)
    .order('date', { ascending: false })
    .limit(60)

  if (!data || data.length === 0) return null

  type Row = { date: string; weight_kg: number }
  const rows = (data as Row[]).filter((r) => r.weight_kg != null)
  if (rows.length === 0) return null

  const current = rows[0].weight_kg
  const start = rows[rows.length - 1].weight_kg

  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
  const weekKey = sevenDaysAgo.toISOString().split('T')[0]
  const lastWeekEntry = rows.find((r) => r.date <= weekKey)
  const deltaWeek = lastWeekEntry ? current - lastWeekEntry.weight_kg : null

  let progressPct: number | null = null
  let daysToTarget: number | null = null
  if (targetWeightKg != null) {
    const totalChange = start - targetWeightKg
    const doneChange = start - current
    if (Math.abs(totalChange) > 0.01) {
      progressPct = Math.max(0, Math.min(1, doneChange / totalChange))
    } else {
      progressPct = 1
    }
    if (targetDate) {
      const today = new Date()
      const td = new Date(targetDate + 'T12:00:00')
      const diff = Math.ceil((td.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
      daysToTarget = diff
    }
  }

  const recent = rows.slice(0, 30).reverse()
  const trend = recent.map((r) => ({ date: r.date, weight: r.weight_kg }))

  return {
    currentKg: current,
    startKg: start,
    targetKg: targetWeightKg,
    targetDate,
    deltaTotal: current - start,
    deltaWeek,
    progressPct,
    daysToTarget,
    trend,
  }
}

export async function getNextAppointment(
  sb: SupabaseClient,
  patientId: string
): Promise<NextAppointment | null> {
  const today = new Date().toISOString().split('T')[0]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sbCast = sb as any
  const { data } = await sbCast
    .from('appointments')
    .select(`
      id, type, status,
      slot:available_slots(date, time),
      doctor:doctors(specialty, public_slug, profile:profiles(name))
    `)
    .eq('patient_id', patientId)
    .in('status', ['confirmed', 'aguardando_pagamento', 'pre_reservado'])
    .order('created_at', { ascending: false })
    .limit(20)

  if (!data) return null

  type Row = {
    id: string
    type: NextAppointment['type']
    status: NextAppointment['status']
    slot: { date: string; time: string } | { date: string; time: string }[] | null
    doctor:
      | { specialty: string | null; public_slug: string | null; profile: { name: string } | { name: string }[] | null }
      | { specialty: string | null; public_slug: string | null; profile: { name: string } | { name: string }[] | null }[]
      | null
  }

  const rows = data as unknown as Row[]
  const upcoming = rows
    .map((r) => {
      const slot = Array.isArray(r.slot) ? r.slot[0] : r.slot
      const doctor = Array.isArray(r.doctor) ? r.doctor[0] : r.doctor
      const profile = doctor?.profile
        ? Array.isArray(doctor.profile)
          ? doctor.profile[0]
          : doctor.profile
        : null
      if (!slot || slot.date < today) return null
      return {
        id: r.id,
        date: slot.date,
        time: slot.time.slice(0, 5),
        type: r.type,
        status: r.status,
        doctorName: profile?.name ?? 'Profissional',
        doctorSpecialty: doctor?.specialty ?? null,
        doctorSlug: doctor?.public_slug ?? null,
      } as NextAppointment
    })
    .filter((x): x is NextAppointment => x !== null)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))

  return upcoming[0] ?? null
}

export async function getLatestBodyComposition(
  sb: SupabaseClient,
  patientId: string
): Promise<BodyCompositionInsight | null> {
  const { data } = await sb
    .from('body_compositions')
    .select('body_fat_pct, muscle_mass_kg, visceral_fat_level, recorded_at')
    .eq('patient_id', patientId)
    .order('recorded_at', { ascending: false })
    .limit(2)

  if (!data || data.length === 0) return null

  type Row = {
    body_fat_pct: number | null
    muscle_mass_kg: number | null
    visceral_fat_level: number | null
    recorded_at: string
  }
  const rows = data as Row[]
  const latest = rows[0]
  const prev = rows[1]

  const delta = (a: number | null, b: number | null | undefined): number | null =>
    a != null && b != null ? a - b : null

  return {
    recordedAt: latest.recorded_at,
    bodyFatPct: latest.body_fat_pct,
    muscleMassKg: latest.muscle_mass_kg,
    visceralFatLevel: latest.visceral_fat_level,
    deltas: {
      bodyFatPct: delta(latest.body_fat_pct, prev?.body_fat_pct),
      muscleMassKg: delta(latest.muscle_mass_kg, prev?.muscle_mass_kg),
      visceralFatLevel: delta(latest.visceral_fat_level, prev?.visceral_fat_level),
    },
  }
}
