import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import type { Json } from '@/types/database'

export const runtime = 'nodejs'

const MealSchema = z.object({
  meal_type: z.string().min(2).max(48),
  time: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  items: z.array(z.string().trim().min(2).max(160)).min(1).max(8),
  observations: z.string().trim().max(500).nullable().optional(),
})

const BodySchema = z.object({
  title: z.string().trim().min(3).max(80).default('Plano alimentar criado por você'),
  meals: z.array(MealSchema).min(1).max(8),
})

function todayIso() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
}

function toFoodItems(items: string[]) {
  return items.map((name) => ({
    name,
    quantity: 1,
    unit: 'porção',
    weight_g: 0,
    protein_g: 0,
    fat_g: 0,
    carbs_g: 0,
    calories: 0,
    substitutes: [],
  }))
}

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
    .select('id')
    .eq('profile_id', profile.id)
    .single()

  if (!patient) return NextResponse.json({ error: 'no_patient' }, { status: 404 })

  const parsed = BodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_payload', issues: parsed.error.flatten() }, { status: 400 })
  }

  const start = todayIso()
  const { data: plan, error: planError } = await supabase
    .from('nutrition_plans')
    .insert({
      patient_id: patient.id,
      title: parsed.data.title,
      valid_from: start,
      source: 'template_cached',
      generated_at: new Date().toISOString(),
      ai_generation_params: { manual: true, created_from: 'patient_self_service' } as Json,
    })
    .select('id')
    .single()

  if (planError || !plan) {
    return NextResponse.json({ error: 'plan_insert_failed', message: planError?.message }, { status: 500 })
  }

  const meals = parsed.data.meals.map((meal, index) => ({
    plan_id: plan.id,
    meal_type: meal.meal_type,
    time: meal.time ?? null,
    foods_json: toFoodItems(meal.items) as unknown as Json,
    observations: meal.observations ?? null,
    sort_order: index,
  }))

  const { error: mealsError } = await supabase.from('nutrition_plan_meals').insert(meals)
  if (mealsError) {
    await supabase.from('nutrition_plans').delete().eq('id', plan.id)
    return NextResponse.json({ error: 'meals_insert_failed', message: mealsError.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true, plan_id: plan.id })
}
