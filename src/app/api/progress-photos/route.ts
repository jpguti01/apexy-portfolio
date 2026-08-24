import { type NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { notifyAssignedDoctorOfPatientMedia } from '@/lib/doctor/media-notifications'

export const runtime = 'nodejs'

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_BYTES = 12 * 1024 * 1024 // 12MB
const ANGLES = ['front', 'side', 'back', 'other'] as const
type Angle = (typeof ANGLES)[number]

const FormSchema = z.object({
  taken_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  weight_kg: z.coerce.number().positive().max(400).optional(),
  notes: z.string().max(500).optional(),
})

function extFor(mime: string): string {
  if (mime === 'image/png') return 'png'
  if (mime === 'image/webp') return 'webp'
  return 'jpg'
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()
  if (!profile) return NextResponse.json({ error: 'no_profile' }, { status: 404 })

  const { data: patient } = await supabase
    .from('patients')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle()
  if (!patient) return NextResponse.json({ error: 'no_patient' }, { status: 404 })

  const form = await request.formData().catch(() => null)
  if (!form) return NextResponse.json({ error: 'invalid_form' }, { status: 400 })

  const meta = FormSchema.safeParse({
    taken_at: form.get('taken_at')?.toString(),
    weight_kg: form.get('weight_kg')?.toString(),
    notes: form.get('notes')?.toString(),
  })
  if (!meta.success) {
    return NextResponse.json({ error: 'invalid_meta', issues: meta.error.issues }, { status: 400 })
  }

  // Coleta arquivos por ângulo
  const filesByAngle: Partial<Record<Angle, File>> = {}
  for (const angle of ANGLES) {
    const f = form.get(angle)
    if (f instanceof File && f.size > 0) filesByAngle[angle] = f
  }

  const submittedAngles = Object.keys(filesByAngle) as Angle[]
  if (submittedAngles.length === 0) {
    return NextResponse.json({ error: 'no_photos' }, { status: 400 })
  }

  // Valida cada arquivo
  for (const angle of submittedAngles) {
    const f = filesByAngle[angle]!
    if (!ALLOWED_MIME.has(f.type)) {
      return NextResponse.json({ error: 'invalid_mime', angle }, { status: 400 })
    }
    if (f.size > MAX_BYTES) {
      return NextResponse.json({ error: 'file_too_large', angle }, { status: 413 })
    }
  }

  const takenAt =
    meta.data.taken_at ??
    new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
  const sessionTs = Date.now()

  // Upload + insert por ângulo (sequencial pra simplificar rollback em erro)
  const uploaded: string[] = [] // paths já no storage, pra cleanup em caso de erro
  const insertedIds: string[] = []
  const inserted: Array<{ angle: Angle; image_url: string; id: string }> = []

  try {
    for (const angle of submittedAngles) {
      const f = filesByAngle[angle]!
      const ext = extFor(f.type)
      const path = `${patient.id}/${sessionTs}-${angle}.${ext}`
      const buf = Buffer.from(await f.arrayBuffer())

      const { error: uploadErr } = await supabase.storage
        .from('body-photos')
        .upload(path, buf, { contentType: f.type, upsert: false })

      if (uploadErr) {
        console.error('[progress-photos] upload failed', { angle, uploadErr })
        throw new Error('upload_failed')
      }
      uploaded.push(path)

      // image_url guarda o path do storage; doctor/patient gera signed URL ao ler
      const { data: row, error: insertErr } = await supabase
        .from('progress_photos')
        .insert({
          patient_id: patient.id,
          image_url: path,
          taken_at: takenAt,
          angle,
          weight_kg: meta.data.weight_kg ?? null,
          notes: meta.data.notes ?? null,
        })
        .select('id')
        .single()

      if (insertErr || !row) {
        console.error('[progress-photos] insert failed', { angle, insertErr })
        throw new Error('insert_failed')
      }
      insertedIds.push(row.id)
      inserted.push({ angle, image_url: path, id: row.id })
    }

    // Fire-and-forget: notifica especialista atribuído (Backlog /hoje refinements).
    // Não bloqueia resposta — erros silenciados em console.warn.
    Promise.resolve().then(async () => {
      try {
        const result = await notifyAssignedDoctorOfPatientMedia(supabase, {
          patientId: patient.id,
          actorProfileId: profile.id,
          type: 'progress_photo_uploaded',
          targetType: 'progress_photo',
          targetId: insertedIds[0],
        })
        if (!result.ok) console.warn('[progress-photos] notify doctor skipped', result.reason)
      } catch (err) {
        console.warn('[progress-photos] notify doctor failed', err)
      }
    })

    return NextResponse.json(
      { taken_at: takenAt, photos: inserted },
      { status: 201 },
    )
  } catch (e) {
    // Rollback best-effort: remove uploads que entraram + rows inseridas
    if (uploaded.length > 0) {
      try {
        await supabase.storage.from('body-photos').remove(uploaded)
      } catch {
        /* swallow */
      }
    }
    if (insertedIds.length > 0) {
      try {
        await supabase.from('progress_photos').delete().in('id', insertedIds)
      } catch {
        /* swallow */
      }
    }
    const message = e instanceof Error ? e.message : 'unknown'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
