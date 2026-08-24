import { type NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { trackEvent } from '@/lib/analytics'
import type { Json } from '@/types/database'

export const runtime = 'nodejs'

// ---------------------------------------------------------------------------
// Schemas — match the actual ai-schema.ts FoodItem / MealOption shapes
// stored in nutrition_plan_meals.foods_json: { day, options: MealOption[] }
// ---------------------------------------------------------------------------

const FoodItemSchema = z.object({
  name: z.string().min(1),
  qty: z.string().min(1),
  kcal: z.number().min(0),
  p: z.number().min(0),  // protein g
  c: z.number().min(0),  // carbs g
  f: z.number().min(0),  // fat g
})

const MealOptionSchema = z.object({
  name: z.string().min(1),
  foods: z.array(FoodItemSchema).min(1),
})

const MealSwapSchema = z.object({
  type: z.literal('meal'),
  plan_meal_id: z.string().uuid(),
  // Replaces the full options array of the meal slot (1–3 options)
  new_options: z.array(MealOptionSchema).min(1).max(3),
})

const ExerciseSwapSchema = z.object({
  type: z.literal('exercise'),
  plan_exercise_id: z.string().uuid(),
  new_exercise: z.object({
    name: z.string().min(1),
    sets: z.number().int().min(1),
    reps: z.string().min(1),
    rest_seconds: z.number().int().min(0),
  }),
})

const BodySchema = z.discriminatedUnion('type', [MealSwapSchema, ExerciseSwapSchema])

// ---------------------------------------------------------------------------
// POST /api/plan/swap
// ---------------------------------------------------------------------------

export async function POST(request: NextRequest) {
  const supabase = await createClient()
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
    .select('id, subscription_tier')
    .eq('profile_id', profile.id)
    .single()
  if (!patient) return NextResponse.json({ error: 'no_patient' }, { status: 404 })

  const tier = patient.subscription_tier ?? 'free'
  if (tier === 'free') {
    return NextResponse.json({ error: 'tier_required', required: 'pro' }, { status: 403 })
  }

  const parsed = BodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_body', issues: parsed.error.issues }, { status: 400 })
  }
  const body = parsed.data

  if (body.type === 'meal') {
    // Validate the meal belongs to this patient via nutrition_plans join
    const { data: meal } = await supabase
      .from('nutrition_plan_meals')
      .select('id, plan_id, foods_json, nutrition_plans!inner(patient_id)')
      .eq('id', body.plan_meal_id)
      .single()

    type MealRow = {
      id: string
      plan_id: string
      foods_json: Json
      nutrition_plans: { patient_id: string }
    }
    if (
      !meal ||
      (meal as unknown as MealRow).nutrition_plans.patient_id !== patient.id
    ) {
      return NextResponse.json({ error: 'meal_not_found' }, { status: 404 })
    }

    // Preserve the `day` field already stored; replace only the options array
    const existing = (meal as unknown as MealRow).foods_json as { day?: number; options?: unknown }
    const updated: Json = {
      day: existing?.day ?? null,
      options: body.new_options,
    } as unknown as Json

    const { error } = await supabase
      .from('nutrition_plan_meals')
      .update({ foods_json: updated })
      .eq('id', body.plan_meal_id)
    if (error) {
      console.error('[swap meal] update failed', error)
      return NextResponse.json({ error: 'update_failed' }, { status: 500 })
    }

    await trackEvent(
      supabase,
      { name: 'plan_meal_swapped', props: {} },
      { patient_id: patient.id },
    )
    return NextResponse.json({ status: 'ok' })
  }

  // exercise swap
  const { data: ex } = await supabase
    .from('workout_plan_exercises')
    .select('id, plan_id, workout_plans!inner(patient_id)')
    .eq('id', body.plan_exercise_id)
    .single()

  type ExRow = {
    id: string
    plan_id: string
    workout_plans: { patient_id: string }
  }
  if (
    !ex ||
    (ex as unknown as ExRow).workout_plans.patient_id !== patient.id
  ) {
    return NextResponse.json({ error: 'exercise_not_found' }, { status: 404 })
  }

  const { error } = await supabase
    .from('workout_plan_exercises')
    .update({
      name: body.new_exercise.name,
      sets: body.new_exercise.sets,
      reps: body.new_exercise.reps,
      rest_seconds: body.new_exercise.rest_seconds,
    })
    .eq('id', body.plan_exercise_id)
  if (error) {
    console.error('[swap exercise] update failed', error)
    return NextResponse.json({ error: 'update_failed' }, { status: 500 })
  }

  await trackEvent(
    supabase,
    { name: 'plan_exercise_swapped', props: {} },
    { patient_id: patient.id },
  )
  return NextResponse.json({ status: 'ok' })
}
