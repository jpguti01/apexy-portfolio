import { revalidatePath } from 'next/cache'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { appDay } from '@/lib/date/app-day'
import { createAdminClient, createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

const optionalNumber = (min: number, max: number) =>
  z.preprocess((value) => {
    if (value === undefined || value === null || value === '') return undefined
    const parsed = typeof value === 'number' ? value : Number(String(value).replace(',', '.'))
    return Number.isFinite(parsed) ? parsed : value
  }, z.number().min(min).max(max).optional())

const BodyCompositionSchema = z.object({
  recorded_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  weight_kg: optionalNumber(20, 400),
  body_fat_pct: optionalNumber(3, 75),
  muscle_mass_kg: optionalNumber(5, 200),
  waist_cm: optionalNumber(30, 250),
  hip_cm: optionalNumber(30, 250),
  chest_cm: optionalNumber(30, 250),
  arm_cm: optionalNumber(10, 120),
  thigh_cm: optionalNumber(10, 140),
  notes: z.string().trim().max(500).optional(),
})

const MEASURE_KEYS = [
  'weight_kg',
  'body_fat_pct',
  'muscle_mass_kg',
  'waist_cm',
  'hip_cm',
  'chest_cm',
  'arm_cm',
  'thigh_cm',
] as const

function bmi(weightKg: number | undefined, heightCm: number | null): number | null {
  if (!weightKg || !heightCm) return null
  const h = heightCm / 100
  return Math.round((weightKg / (h * h)) * 100) / 100
}

function recordedAtIso(day: string): string {
  return new Date(`${day}T12:00:00-03:00`).toISOString()
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const parsed = BodyCompositionSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_payload', issues: parsed.error.issues }, { status: 400 })
  }

  const body = parsed.data
  const hasMeasure = MEASURE_KEYS.some((key) => typeof body[key] === 'number')
  if (!hasMeasure) {
    return NextResponse.json({ error: 'no_measurements' }, { status: 400 })
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!profile) {
    return NextResponse.json({ error: 'no_profile' }, { status: 404 })
  }

  const { data: patient } = await supabase
    .from('patients')
    .select('id, height_cm, assigned_doctor_id')
    .eq('profile_id', profile.id)
    .maybeSingle()

  if (!patient) {
    return NextResponse.json({ error: 'no_patient' }, { status: 404 })
  }

  if (!patient.assigned_doctor_id) {
    return NextResponse.json({ error: 'no_assigned_doctor' }, { status: 409 })
  }

  const admin = createAdminClient()
  const day = body.recorded_at ?? appDay()
  const notes = body.notes
    ? `Auto-relato do paciente: ${body.notes}`
    : 'Auto-relato do paciente pelo app.'

  const { data: inserted, error: insertError } = await admin
    .from('body_compositions')
    .insert({
      patient_id: patient.id,
      recorded_by: patient.assigned_doctor_id,
      recorded_at: recordedAtIso(day),
      method: 'auto_relato_paciente',
      height_cm: patient.height_cm ?? null,
      bmi: bmi(body.weight_kg, patient.height_cm),
      weight_kg: body.weight_kg ?? null,
      body_fat_pct: body.body_fat_pct ?? null,
      muscle_mass_kg: body.muscle_mass_kg ?? null,
      waist_cm: body.waist_cm ?? null,
      hip_cm: body.hip_cm ?? null,
      chest_cm: body.chest_cm ?? null,
      arm_cm: body.arm_cm ?? null,
      thigh_cm: body.thigh_cm ?? null,
      notes,
    })
    .select('id, recorded_at')
    .single()

  if (insertError || !inserted) {
    console.error('[patient/body-composition] insert failed', insertError)
    return NextResponse.json({ error: 'insert_failed' }, { status: 500 })
  }

  if (typeof body.weight_kg === 'number') {
    const { error: checkinError } = await admin
      .from('daily_checkins')
      .upsert(
        {
          patient_id: patient.id,
          date: day,
          weight_kg: body.weight_kg,
          source: 'app',
        },
        { onConflict: 'patient_id,date' },
      )

    if (checkinError) {
      console.error('[patient/body-composition] daily_checkins upsert failed', checkinError)
    }

    const { error: patientError } = await admin
      .from('patients')
      .update({ current_weight_kg: body.weight_kg })
      .eq('id', patient.id)

    if (patientError) {
      console.error('[patient/body-composition] patient weight sync failed', patientError)
    }
  }

  revalidatePath('/hoje')
  revalidatePath('/progresso')
  revalidatePath('/meu-plano')

  return NextResponse.json({ ok: true, id: inserted.id, recorded_at: inserted.recorded_at }, { status: 201 })
}
