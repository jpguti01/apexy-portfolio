import { type NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_BYTES = 5 * 1024 * 1024 // 5MB

const FormSchema = z.object({
  patient_id: z.string().uuid(),
  taken_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  angle: z.enum(['front', 'side', 'back', 'other']),
  weight_kg: z.coerce.number().positive().max(400).optional(),
  notes: z.string().max(500).optional(),
})

function extFor(mime: string): string {
  if (mime === 'image/png') return 'png'
  if (mime === 'image/webp') return 'webp'
  return 'jpg'
}

/**
 * POST /api/doctor/progress-photos
 *
 * Doctor faz upload direto de uma foto de evolução pro paciente atribuído.
 * Diferente de /api/progress-photos (single-angle, doctor-side) e de
 * /api/progress-photos POST original (multi-angle, patient-side).
 *
 * Body: FormData com:
 *   - patient_id (UUID, obrigatório)
 *   - angle (front|side|back|other)
 *   - file (image/jpeg|png|webp, max 5MB)
 *   - taken_at (YYYY-MM-DD, opcional, default hoje)
 *   - weight_kg (opcional)
 *   - notes (opcional, max 500)
 *
 * Ownership: doctor.assigned ao paciente OU admin.
 * Não notifica ninguém (doctor uploadando é registro, não evento patient-side).
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('user_id', user.id)
    .single()
  if (!profile) return NextResponse.json({ error: 'no_profile' }, { status: 404 })
  if (profile.role !== 'doctor' && profile.role !== 'admin') {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  }

  const form = await request.formData().catch(() => null)
  if (!form) return NextResponse.json({ error: 'invalid_form' }, { status: 400 })

  const meta = FormSchema.safeParse({
    patient_id: form.get('patient_id')?.toString(),
    taken_at: form.get('taken_at')?.toString() || undefined,
    angle: form.get('angle')?.toString(),
    weight_kg: form.get('weight_kg')?.toString() || undefined,
    notes: form.get('notes')?.toString() || undefined,
  })
  if (!meta.success) {
    return NextResponse.json({ error: 'invalid_meta', issues: meta.error.issues }, { status: 400 })
  }

  const file = form.get('file')
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: 'no_file' }, { status: 400 })
  }
  if (!ALLOWED_MIME.has(file.type)) {
    return NextResponse.json({ error: 'invalid_mime' }, { status: 400 })
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'file_too_large' }, { status: 413 })
  }

  // Ownership: admin bypassa, doctor precisa ser assigned ao paciente
  if (profile.role === 'doctor') {
    const { data: doctor } = await supabase
      .from('doctors')
      .select('id')
      .eq('profile_id', profile.id)
      .maybeSingle()
    if (!doctor) return NextResponse.json({ error: 'no_doctor' }, { status: 403 })

    const { data: patient } = await supabase
      .from('patients')
      .select('assigned_doctor_id')
      .eq('id', meta.data.patient_id)
      .maybeSingle()
    if (!patient) return NextResponse.json({ error: 'patient_not_found' }, { status: 404 })
    if (patient.assigned_doctor_id !== doctor.id) {
      return NextResponse.json({ error: 'not_assigned_to_you' }, { status: 403 })
    }
  }

  const takenAt =
    meta.data.taken_at ??
    new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
  const sessionTs = Date.now()
  const ext = extFor(file.type)
  const path = `${meta.data.patient_id}/${sessionTs}-${meta.data.angle}-doc.${ext}`

  try {
    const buf = Buffer.from(await file.arrayBuffer())
    const { error: uploadErr } = await supabase.storage
      .from('body-photos')
      .upload(path, buf, { contentType: file.type, upsert: false })

    if (uploadErr) {
      return NextResponse.json({ error: 'upload_failed', detail: uploadErr.message }, { status: 500 })
    }

    const { data: row, error: insertErr } = await supabase
      .from('progress_photos')
      .insert({
        patient_id: meta.data.patient_id,
        image_url: path,
        taken_at: takenAt,
        angle: meta.data.angle,
        weight_kg: meta.data.weight_kg ?? null,
        notes: meta.data.notes ?? null,
      })
      .select('id, image_url, angle, taken_at, weight_kg, notes')
      .single()

    if (insertErr || !row) {
      // Rollback upload
      try { await supabase.storage.from('body-photos').remove([path]) } catch { /* swallow */ }
      return NextResponse.json({ error: 'insert_failed', detail: insertErr?.message }, { status: 500 })
    }

    return NextResponse.json({ photo: row }, { status: 201 })
  } catch (e) {
    const message = e instanceof Error ? e.message : 'unknown'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
