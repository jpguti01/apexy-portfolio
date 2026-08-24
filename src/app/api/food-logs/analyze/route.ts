import { type NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { analyzeWithVision } from '@/lib/food-log/vision'
import { matchVisionItems } from '@/lib/food-log/content-matcher'
import {
  getDailySnapsQuota,
  getModelForTier,
  shouldRetryWithSonnet,
  type FoodLogTier,
} from '@/lib/food-log/limits'
import { trackEvent } from '@/lib/analytics'
import { spendTokensWithClient } from '@/lib/tokens/spend'
import { getBalanceWithClient } from '@/lib/tokens/balance'
import { TOKEN_COSTS } from '@/lib/tokens/catalog'

export const runtime = 'nodejs'
export const maxDuration = 30

// Fotos analisadas e nunca persistidas em POST /api/food-logs sao removidas
// pelo cron /api/cron/vision-cleanup quando ficam orfas por mais de 24h.

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_BYTES = 2 * 1024 * 1024 // 2MB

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
    .select('id, subscription_tier')
    .eq('profile_id', profile.id)
    .maybeSingle()
  if (!patient) return NextResponse.json({ error: 'no_patient' }, { status: 404 })

  const tier = (patient.subscription_tier ?? 'free') as FoodLogTier
  const quota = getDailySnapsQuota(tier)

  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: 'invalid_form' }, { status: 400 })
  }

  // Quando o paciente bate o limite diário, o client pode oferecer pagamento
  // via tokens (3 tokens / análise). O flag vem como campo FormData
  // `use_tokens=true` para sobreviver ao multipart sem precisar de header.
  const useTokens = formData.get('use_tokens') === 'true'

  const { data: usage } = await supabase
    .from('food_log_daily_usage')
    .select('count')
    .eq('patient_id', patient.id)
    .eq('date', today)
    .maybeSingle()

  const usedToday = usage?.count ?? 0
  if (usedToday >= quota && !useTokens) {
    await trackEvent(
      supabase,
      { name: 'food_log_limit_reached', props: { tier, limit: quota } },
      { patient_id: patient.id },
    )
    const { balance } = await getBalanceWithClient(supabase, patient.id)
    return NextResponse.json(
      {
        error: 'limit_reached',
        limit: quota,
        tier,
        reset_at: nextMidnightSp(),
        spend_option: {
          feature: 'photo_meal' as const,
          cost: TOKEN_COSTS.photo_meal,
          balance,
        },
      },
      { status: 429 },
    )
  }

  // Se o paciente optou por pagar com tokens, debita ANTES de qualquer
  // chamada à vision API (mesma semântica de cobrança da quota: o recurso
  // caro é a análise, não o save).
  if (useTokens) {
    const spend = await spendTokensWithClient(supabase, patient.id, 'photo_meal')
    if (!spend.ok) {
      if (spend.reason === 'insufficient') {
        const { balance } = await getBalanceWithClient(supabase, patient.id)
        return NextResponse.json(
          {
            error: 'insufficient_tokens',
            cost: spend.cost,
            balance,
            spend_option: {
              feature: 'photo_meal' as const,
              cost: TOKEN_COSTS.photo_meal,
              balance,
            },
          },
          { status: 402 },
        )
      }
      return NextResponse.json({ error: 'spend_failed' }, { status: 500 })
    }
  }

  const photo = formData.get('photo')
  if (!(photo instanceof File)) {
    return NextResponse.json({ error: 'photo_missing' }, { status: 400 })
  }
  if (!ALLOWED_MIME.has(photo.type)) {
    return NextResponse.json({ error: 'invalid_mime' }, { status: 415 })
  }
  const buf = Buffer.from(await photo.arrayBuffer())
  if (buf.byteLength > MAX_BYTES) {
    return NextResponse.json({ error: 'photo_too_large' }, { status: 413 })
  }

  const tempName = `${patient.id}/${crypto.randomUUID()}.${extOf(photo.type)}`
  const { error: uploadErr } = await supabase
    .storage.from('meal-photos')
    .upload(tempName, buf, { contentType: photo.type, upsert: false })
  if (uploadErr) {
    console.error('[food-log] upload failed', uploadErr)
    return NextResponse.json({ error: 'upload_failed' }, { status: 500 })
  }

  const startedAt = Date.now()
  let analysis
  let modelUsed: 'haiku' | 'sonnet' = getModelForTier(tier)
  const mediaType = photo.type as 'image/jpeg' | 'image/png' | 'image/webp'

  try {
    analysis = await analyzeWithVision({
      imageBase64: buf.toString('base64'),
      mediaType,
      model: modelUsed,
    })
  } catch (err) {
    console.error('[food-log] vision error', err)
    if (shouldRetryWithSonnet(tier)) {
      try {
        modelUsed = 'sonnet'
        analysis = await analyzeWithVision({
          imageBase64: buf.toString('base64'),
          mediaType,
          model: 'sonnet',
        })
      } catch (err2) {
        console.error('[food-log] vision retry error', err2)
        await supabase.storage.from('meal-photos').remove([tempName])
        await trackEvent(
          supabase,
          { name: 'food_photo_analysis_failed', props: { error_kind: 'vision_error', tier } },
          { patient_id: patient.id },
        )
        return NextResponse.json({ error: 'vision_unavailable' }, { status: 503 })
      }
    } else {
      await supabase.storage.from('meal-photos').remove([tempName])
      await trackEvent(
        supabase,
        { name: 'food_photo_analysis_failed', props: { error_kind: 'vision_error', tier } },
        { patient_id: patient.id },
      )
      return NextResponse.json({ error: 'vision_unavailable' }, { status: 503 })
    }
  }

  if (analysis.items.length === 0) {
    await supabase.storage.from('meal-photos').remove([tempName])
    await trackEvent(
      supabase,
      { name: 'food_photo_analysis_failed', props: { error_kind: 'no_food_detected', tier } },
      { patient_id: patient.id },
    )
    return NextResponse.json({ error: 'no_food_detected' }, { status: 422 })
  }

  const matched = await matchVisionItems(supabase, analysis.items)
  const totals = matched.reduce(
    (acc, it) => ({
      kcal: acc.kcal + it.kcal,
      protein_g: acc.protein_g + it.protein_g,
      carb_g: acc.carb_g + it.carb_g,
      fat_g: acc.fat_g + it.fat_g,
    }),
    { kcal: 0, protein_g: 0, carb_g: 0, fat_g: 0 },
  )

  const catalogMatchRatio =
    matched.length > 0
      ? matched.filter((m) => m.origin === 'catalog').length / matched.length
      : 0

  // Consome a quota aqui (não no save): evita TOCTOU onde o paciente
  // dispara N /analyze em paralelo antes de qualquer save incrementar
  // o contador. Falha ao salvar ainda gastou quota — a análise em si
  // é o recurso caro. Quando pago via tokens, não conta para a quota
  // diária — paciente já pagou via spend.
  if (!useTokens) {
    await supabase.rpc('increment_food_log_usage', {
      p_patient_id: patient.id,
      p_date: today,
    })
  }

  await trackEvent(
    supabase,
    {
      name: 'food_photo_analysis_succeeded',
      props: {
        confidence: analysis.confidence,
        items_count: matched.length,
        catalog_match_ratio: catalogMatchRatio,
        latency_ms: Date.now() - startedAt,
        tier,
      },
    },
    { patient_id: patient.id },
  )

  return NextResponse.json({
    photo_path: tempName,
    items: matched,
    totals: {
      kcal: round1(totals.kcal),
      protein_g: round1(totals.protein_g),
      carb_g: round1(totals.carb_g),
      fat_g: round1(totals.fat_g),
    },
    confidence: analysis.confidence,
    meal_slot: analysis.meal_slot,
    model_used: modelUsed,
  })
}

function round1(n: number) {
  return Math.round(n * 10) / 10
}

function extOf(mime: string): string {
  return mime === 'image/jpeg' ? 'jpg' : mime === 'image/png' ? 'png' : 'webp'
}

function nextMidnightSp(): string {
  // "today" em São Paulo no formato YYYY-MM-DD, depois +1 dia, depois
  // ancorado em 00:00 com offset BRT explícito (-03:00). Brasil
  // aboliu o horário de verão em 2019, então o offset é estável.
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
  const next = new Date(today + 'T00:00:00-03:00')
  next.setUTCDate(next.getUTCDate() + 1)
  return next.toISOString()
}
