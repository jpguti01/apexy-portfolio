import { type NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createAdminClient, createClient } from '@/lib/supabase/server'
import { canRegenerate, daysUntilRegenAllowed, type Tier } from '@/lib/plans/policy'
import { computeSignature, hashSignature } from '@/lib/plans/signature'
import { generateNutritionPlan } from '@/lib/nutrition/generator'
import { generateWorkoutPlan } from '@/lib/workout/generator'
import { lookupTemplate, upsertTemplate } from '@/lib/plans/template-cache'
import { NUTRITION_PROMPT_VERSION } from '@/lib/nutrition/ai-prompt'
import { WORKOUT_PROMPT_VERSION } from '@/lib/workout/ai-prompt'
import { trackEvent } from '@/lib/analytics'
import { hasBlockingClinicalConditions, getBlockingConditions } from '@/lib/onboarding/clinical-conditions'
import type { PlanResponse } from '@/lib/nutrition/ai-schema'
import type { WorkoutPlan } from '@/lib/workout/ai-schema'
import type { Json } from '@/types/database'
import { spendTokensWithClient } from '@/lib/tokens/spend'
import { getBalanceWithClient } from '@/lib/tokens/balance'
import { TOKEN_COSTS } from '@/lib/tokens/catalog'

export const runtime = 'nodejs'
export const maxDuration = 60

const BodySchema = z.object({
  kind: z.enum(['nutrition', 'workout', 'both']),
  // Quando true, o paciente paga via tokens (5 tokens) e bypassa cooldown.
  // O debit acontece antes de qualquer geração — falha de geração não retorna
  // os tokens (mesma semântica de outras features pagas).
  use_tokens: z.boolean().optional(),
})

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type SupabaseClient = Awaited<ReturnType<typeof createClient>>
type AdminClient = ReturnType<typeof createAdminClient>
type GeneratedSource = 'ai' | 'template_cached'

function calcAge(birthDate: string): number {
  const d = new Date(birthDate)
  return Math.floor((Date.now() - d.getTime()) / (365.25 * 24 * 3600 * 1000))
}

async function persistNutritionPlan(
  supabase: SupabaseClient | AdminClient,
  patientId: string,
  payload: PlanResponse,
  source: GeneratedSource,
): Promise<void> {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })

  // Invalidate current active plan
  await supabase
    .from('nutrition_plans')
    .update({ valid_until: today })
    .eq('patient_id', patientId)
    .in('source', ['ai', 'template_cached'])
    .is('valid_until', null)

  const { data: plan, error: planErr } = await supabase
    .from('nutrition_plans')
    .insert({
      patient_id: patientId,
      title: source === 'template_cached' ? 'Plano base Apexy atualizado' : 'Plano regenerado pelo Apex',
      valid_from: today,
      source,
      generated_at: new Date().toISOString(),
    })
    .select('id')
    .single()
  if (planErr || !plan) throw new Error(`nutrition_plans insert failed: ${planErr?.message}`)

  // Flatten all 7 days × 5 meals — same layout as onboarding/finish
  const meals = payload.days.flatMap((day, dayIdx) =>
    day.meals.map((meal, mealIdx) => ({
      plan_id: plan.id,
      meal_type: meal.type,
      time: meal.time,
      foods_json: { day: day.day, options: meal.options } as unknown as Json,
      sort_order: dayIdx * 5 + mealIdx,
    })),
  )
  const { error: mealsErr } = await supabase.from('nutrition_plan_meals').insert(meals)
  if (mealsErr) {
    await supabase.from('nutrition_plans').delete().eq('id', plan.id)
    throw new Error(`nutrition_plan_meals insert failed: ${mealsErr.message}`)
  }
}

// ---------------------------------------------------------------------------
// POST /api/plan/regenerate
// ---------------------------------------------------------------------------

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const admin = createAdminClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()
  if (!profile) return NextResponse.json({ error: 'no_profile' }, { status: 404 })

  const { data: patient } = await supabase
    .from('patients')
    .select(
      'id, subscription_tier, sex, birth_date, height_cm, current_weight_kg, activity_level, nutrition_goal, dietary_restrictions, training_days_per_week, last_nutrition_regen_at, last_workout_regen_at',
    )
    .eq('profile_id', profile.id)
    .single()
  if (!patient) return NextResponse.json({ error: 'no_patient' }, { status: 404 })

  const restrictions = patient.dietary_restrictions ?? []
  if (hasBlockingClinicalConditions(restrictions)) {
    const blockers = getBlockingConditions(restrictions)
    await trackEvent(
      supabase,
      {
        name: 'clinical_block_triggered',
        props: {
          condition_codes: blockers.map((b) => b.value),
          action: 'block_regenerate',
        },
      },
      { patient_id: patient.id },
    )
    return NextResponse.json(
      {
        error: 'clinical_block',
        conditions: blockers.map((b) => ({ value: b.value, label: b.label })),
      },
      { status: 403 },
    )
  }

  const tier = (patient.subscription_tier ?? 'free') as Tier

  if (tier === 'free') {
    return NextResponse.json(
      {
        error: 'starter_program_only',
        message: 'O plano Free inclui uma única geração inicial de 30 dias. Novos ciclos exigem acompanhamento contratado.',
        upgrade_url: '/plano-profissional?upgrade=pro#planos',
      },
      { status: 403 },
    )
  }

  const parsed = BodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'invalid_body' }, { status: 400 })
  const { kind, use_tokens: useTokens } = parsed.data

  // Cooldown checks
  const checks: Array<{ kind: 'nutrition' | 'workout'; lastAt: string | null }> = []
  if (kind === 'nutrition' || kind === 'both') {
    checks.push({ kind: 'nutrition', lastAt: patient.last_nutrition_regen_at })
  }
  if (kind === 'workout' || kind === 'both') {
    checks.push({ kind: 'workout', lastAt: patient.last_workout_regen_at })
  }

  // Se o paciente optou por pagar com tokens, debita ANTES de qualquer
  // geração. Falha de débito (saldo insuficiente) → 402 sem efeito colateral.
  // Cooldown é bypassado nesse caminho.
  if (useTokens) {
    const spend = await spendTokensWithClient(supabase, patient.id, 'plan_regen')
    if (!spend.ok) {
      if (spend.reason === 'insufficient') {
        const { balance } = await getBalanceWithClient(supabase, patient.id)
        return NextResponse.json(
          {
            error: 'insufficient_tokens',
            cost: spend.cost,
            balance,
            spend_option: {
              feature: 'plan_regen' as const,
              cost: TOKEN_COSTS.plan_regen,
              balance,
            },
          },
          { status: 402 },
        )
      }
      return NextResponse.json({ error: 'spend_failed' }, { status: 500 })
    }
  } else {
    for (const c of checks) {
      const lastDate = c.lastAt ? new Date(c.lastAt) : null
      if (!canRegenerate(tier, lastDate)) {
        const { balance } = await getBalanceWithClient(supabase, patient.id)
        return NextResponse.json(
          {
            error: 'cooldown',
            kind: c.kind,
            days_remaining: daysUntilRegenAllowed(tier, lastDate),
            spend_option: {
              feature: 'plan_regen' as const,
              cost: TOKEN_COSTS.plan_regen,
              balance,
            },
          },
          { status: 429 },
        )
      }
    }
  }

  const signature = computeSignature({
    sex: patient.sex,
    birth_date: patient.birth_date,
    height_cm: patient.height_cm,
    current_weight_kg: patient.current_weight_kg,
    nutrition_goal: patient.nutrition_goal,
    dietary_restrictions: patient.dietary_restrictions ?? [],
    activity_level: patient.activity_level,
    training_days_per_week: patient.training_days_per_week ?? 4,
  })
  const signatureHash = hashSignature(signature)
  const regeneratedSources: Partial<Record<'nutrition' | 'workout', GeneratedSource>> = {}

  try {
    if (kind === 'nutrition' || kind === 'both') {
      const cached = await lookupTemplate(admin, 'nutrition', NUTRITION_PROMPT_VERSION, signatureHash)
      const source: GeneratedSource = cached ? 'template_cached' : 'ai'
      let payload: PlanResponse
      let generatedModel: string | null = null
      if (cached) {
        payload = cached.payload as unknown as PlanResponse
      } else {
        const generated = await generateNutritionPlan({
          signature,
          weight_kg: patient.current_weight_kg ?? 70,
          height_cm: patient.height_cm ?? 170,
          age: calcAge(patient.birth_date ?? '1990-01-01'),
          activity_level: patient.activity_level ?? 'moderado',
        })
        payload = generated.payload
        generatedModel = generated.ai_model
      }
      if (!cached) {
        await upsertTemplate(admin, {
          kind: 'nutrition',
          signature_hash: signatureHash,
          signature_data: signature as unknown as Json,
          payload: payload as unknown as Json,
          ai_model: generatedModel ?? 'apex-nutrition-generator',
          ai_prompt_ver: NUTRITION_PROMPT_VERSION,
        })
      }
      await persistNutritionPlan(admin, patient.id, payload, source)
      regeneratedSources.nutrition = source
      await supabase
        .from('patients')
        .update({ last_nutrition_regen_at: new Date().toISOString() })
        .eq('id', patient.id)
    }

    if (kind === 'workout' || kind === 'both') {
      const cached = await lookupTemplate(admin, 'workout', WORKOUT_PROMPT_VERSION, signatureHash)
      const source: GeneratedSource = cached ? 'template_cached' : 'ai'
      let payload: WorkoutPlan
      let generatedModel: string | null = null
      if (cached) {
        payload = cached.payload as unknown as WorkoutPlan
      } else {
        const generated = await generateWorkoutPlan(signature)
        payload = generated.payload
        generatedModel = generated.ai_model
      }
      if (!cached) {
        await upsertTemplate(admin, {
          kind: 'workout',
          signature_hash: signatureHash,
          signature_data: signature as unknown as Json,
          payload: payload as unknown as Json,
          ai_model: generatedModel ?? 'apex-workout-generator',
          ai_prompt_ver: WORKOUT_PROMPT_VERSION,
        })
      }
      // Hard-replace: delete old workout plans for this patient
      await admin.from('workout_plans').delete().eq('patient_id', patient.id).in('source', ['ai', 'template_cached'])
      for (const day of payload.weekly_split) {
        const { data: wp, error: wpErr } = await admin
          .from('workout_plans')
          .insert({
            patient_id: patient.id,
            created_by: profile.id,
            title: day.title,
            description: `${day.estimated_duration_min} min`,
            day_of_week: null,
            source,
          })
          .select('id')
          .single()
        if (wpErr || !wp) throw new Error(`workout_plans insert failed: ${wpErr?.message}`)

        const exercises = day.exercises.map((ex, i) => ({
          plan_id: wp.id,
          name: ex.name,
          sets: ex.sets,
          reps: ex.reps,
          rest_seconds: ex.rest_seconds,
          notes: ex.notes ?? null,
          sort_order: i,
        }))
        const { error: exErr } = await admin.from('workout_plan_exercises').insert(exercises)
        if (exErr) {
          await admin.from('workout_plans').delete().eq('id', wp.id)
          throw new Error(`workout_plan_exercises insert failed: ${exErr.message}`)
        }
      }
      await supabase
        .from('patients')
        .update({ last_workout_regen_at: new Date().toISOString() })
        .eq('id', patient.id)
      regeneratedSources.workout = source
    }

    await trackEvent(
      supabase,
      { name: 'plan_regenerated', props: { kind, tier, ...regeneratedSources } },
      { patient_id: patient.id },
    )

    try {
      const { createApexEvent } = await import('@/lib/apex-proactive/engine')
      const { getCurrentTier } = await import('@/lib/tiers')
      const currentTier = await getCurrentTier(supabase)
      const { data: profileForEvent } = await supabase
        .from('profiles')
        .select('name')
        .eq('user_id', user.id)
        .maybeSingle()
      const diffSummary =
        kind === 'both'
          ? 'plano de nutricao e treino atualizados'
          : kind === 'nutrition'
            ? 'plano de nutricao atualizado'
            : 'plano de treino atualizado'
      await createApexEvent(supabase, {
        patientId: patient.id,
        profileName: profileForEvent?.name ?? 'voce',
        tier: currentTier,
        triggerType: 'new_plan_generated',
        payload: { diffSummary },
      })
    } catch (err) {
      console.error('[apex-proativo] new_plan_generated hook (regenerate) falhou', err)
    }

    return NextResponse.json({ status: 'ok', kind })
  } catch (err) {
    console.error('[plan/regenerate] failed', err)
    return NextResponse.json({ error: 'generation_failed' }, { status: 500 })
  }
}
