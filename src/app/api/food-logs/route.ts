import { type NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { trackEvent } from '@/lib/analytics'
import { invalidateOnEvent } from '@/lib/apex/insights/invalidation'
import { notifyAssignedDoctorOfPatientMedia } from '@/lib/doctor/media-notifications'

export const runtime = 'nodejs'

const ItemSchema = z.object({
  name: z.string().min(1).max(120),
  quantity_g: z.number().nonnegative(),
  kcal: z.number().nonnegative(),
  protein_g: z.number().nonnegative(),
  carb_g: z.number().nonnegative(),
  fat_g: z.number().nonnegative(),
  content_item_id: z.string().uuid().nullable(),
  origin: z.enum(['catalog', 'ai_estimate', 'manual']),
})

const BodySchema = z.object({
  photo_path: z.string().nullable(),
  meal_slot: z.enum(['cafe', 'almoco', 'lanche', 'jantar', 'outro']),
  items: z.array(ItemSchema).min(1).max(20),
  notes: z.string().max(500).optional().nullable(),
  confidence: z.enum(['high', 'medium', 'low']),
  source: z.enum(['photo', 'chat', 'manual']),
  edited_before_save: z.boolean().optional().default(false),
})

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

  const parsed = BodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'invalid_body', issues: parsed.error.issues },
      { status: 400 },
    )
  }
  const body = parsed.data

  const totals = body.items.reduce(
    (acc, it) => ({
      kcal: acc.kcal + it.kcal,
      protein_g: acc.protein_g + it.protein_g,
      carb_g: acc.carb_g + it.carb_g,
      fat_g: acc.fat_g + it.fat_g,
    }),
    { kcal: 0, protein_g: 0, carb_g: 0, fat_g: 0 },
  )

  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })

  const itemsPayload = body.items.map((it, i) => ({
    name: it.name,
    content_item_id: it.content_item_id ?? '',
    quantity_g: it.quantity_g,
    kcal: it.kcal,
    protein_g: it.protein_g,
    carb_g: it.carb_g,
    fat_g: it.fat_g,
    origin: it.origin,
    position: i,
  }))

  // Atomic insert (food_logs + food_log_items numa única transação).
  // Quota foi consumida em /analyze quando source==='photo'; chat/manual
  // não contam pra quota de fotos.
  // RPC aceita NULL no PG mas tipos gerados marcam como string. Cast explicito.
  const { data: rpcRows, error: rpcErr } = await supabase.rpc('save_food_log_with_items', {
    p_patient_id: patient.id,
    p_date: today,
    p_photo_path: body.photo_path as string,
    p_meal_slot: body.meal_slot,
    p_total_kcal: round1(totals.kcal),
    p_total_protein_g: round1(totals.protein_g),
    p_total_carb_g: round1(totals.carb_g),
    p_total_fat_g: round1(totals.fat_g),
    p_confidence: body.confidence,
    p_source: body.source,
    p_notes: (body.notes ?? null) as unknown as string,
    p_items: itemsPayload,
  })

  const log = Array.isArray(rpcRows) ? rpcRows[0] : rpcRows
  if (rpcErr || !log) {
    console.error('[food-log] save rpc failed', rpcErr)
    return NextResponse.json({ error: 'insert_failed' }, { status: 500 })
  }

  const catalogMatchRatio =
    body.items.filter((i) => i.origin === 'catalog').length / body.items.length

  await trackEvent(
    supabase,
    {
      name: 'food_log_saved',
      props: {
        source: body.source,
        items_count: body.items.length,
        edited_before_save: body.edited_before_save,
        catalog_match_ratio: catalogMatchRatio,
      },
    },
    { patient_id: patient.id },
  )

  // Invalida cache de insights do Apex (best-effort, falha silenciosa)
  try {
    await invalidateOnEvent(supabase, patient.id, 'meal_logged', today)
  } catch (e) {
    console.error('[food-logs] insights invalidation failed', e)
  }

  if (body.source === 'photo' && body.photo_path) {
    try {
      const notification = await notifyAssignedDoctorOfPatientMedia(supabase, {
        patientId: patient.id,
        actorProfileId: profile.id,
        type: 'food_photo_uploaded',
        targetType: 'food_log',
        targetId: log.id,
      })
      if (!notification.ok) console.warn('[food-logs] notify doctor skipped', notification.reason)
    } catch (e) {
      console.warn('[food-logs] notify doctor failed', e)
    }
  }

  return NextResponse.json({ id: log.id, date: log.date }, { status: 201 })
}

function round1(n: number) {
  return Math.round(n * 10) / 10
}
