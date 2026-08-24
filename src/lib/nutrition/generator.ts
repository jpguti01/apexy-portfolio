// src/lib/nutrition/generator.ts
import Anthropic from '@anthropic-ai/sdk'
import { buildPrompt, NUTRITION_PROMPT_VERSION } from './ai-prompt'
import { PlanResponseSchema, type PlanResponse } from './ai-schema'
import { computeTargets } from './targets'
import type { ActivityLevel, NutritionGoal, Sex, Somatotype } from './targets'
import type { Signature } from '@/lib/plans/signature'
import { isAnthropicBillingError, isBreakerOpen, openBreaker } from '@/lib/apex/_shared/billing-guard'

const MAX_RETRIES = 3
const MODEL = 'claude-sonnet-4-6'

export type NutritionGenerateInput = {
  signature: Signature
  weight_kg: number
  height_cm: number
  age: number
  activity_level: string
}

export type NutritionGenerateResult = {
  payload: PlanResponse
  ai_model: string
  ai_prompt_ver: string
}

function mapSex(sig: Signature['sex']): Sex {
  if (sig === 'M') return 'male'
  if (sig === 'F') return 'female'
  return 'unspecified'
}

function mapGoal(goal: Signature['goal']): NutritionGoal {
  const map: Record<Signature['goal'], NutritionGoal> = {
    emagrecer: 'cutting',
    ganhar_massa: 'bulking',
    manter: 'maintenance',
    performance: 'recomposition',
  }
  return map[goal]
}

function mapActivityLevel(level: string): ActivityLevel {
  const map: Record<string, ActivityLevel> = {
    sedentario: 'sedentary',
    leve: 'light',
    moderado: 'moderate',
    intenso: 'intense',
    atleta: 'athlete',
    // English variants (passthrough-safe)
    sedentary: 'sedentary',
    light: 'light',
    moderate: 'moderate',
    intense: 'intense',
    athlete: 'athlete',
  }
  return map[level] ?? 'moderate'
}

function mapSomatotype(bmi_band: Signature['bmi_band']): Somatotype {
  if (bmi_band === 'obeso_I' || bmi_band === 'obeso_II_plus') return 'endomorph'
  if (bmi_band === 'abaixo') return 'ectomorph'
  return 'mesomorph'
}

export async function generateNutritionPlan(
  input: NutritionGenerateInput,
): Promise<NutritionGenerateResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY missing')
  if (isBreakerOpen()) throw new Error('anthropic_billing_breaker_open')

  const client = new Anthropic({ apiKey })

  const targets = computeTargets({
    sex: mapSex(input.signature.sex),
    age: input.age,
    weight_kg: input.weight_kg,
    height_cm: input.height_cm,
    activity_level: mapActivityLevel(input.activity_level),
    somatotype: mapSomatotype(input.signature.bmi_band),
    goal: mapGoal(input.signature.goal),
  })

  const prompt = buildPrompt(input.signature, {
    kcal: targets.kcal,
    protein_g: targets.protein_g,
    carbs_g: targets.carb_g,
    fat_g: targets.fat_g,
  })

  let lastErr: unknown = null
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const resp = await client.messages.create({
        model: MODEL,
        max_tokens: 4096,
        temperature: 0.3,
        messages: [{ role: 'user', content: prompt }],
      })
      const text = resp.content
        .filter((c): c is Anthropic.TextBlock => c.type === 'text')
        .map((c) => c.text)
        .join('')
      const cleaned = text.replace(/^```json\s*/, '').replace(/\s*```$/, '').trim()
      const parsed = JSON.parse(cleaned)
      const validated = PlanResponseSchema.parse(parsed)

      const totals = sumPlanMacros(validated)
      const drift = computeMacroDrift(totals, {
        kcal: targets.kcal,
        protein_g: targets.protein_g,
        carb_g: targets.carb_g,
        fat_g: targets.fat_g,
      })
      if (drift.maxDeviation > 0.1) {
        throw new Error(
          `plano fora do target (${(drift.maxDeviation * 100).toFixed(0)}% de desvio em ${drift.worstField}): kcal=${totals.kcal}/${targets.kcal}, P=${totals.protein_g}/${targets.protein_g}, C=${totals.carb_g}/${targets.carb_g}, F=${totals.fat_g}/${targets.fat_g}`,
        )
      }

      return {
        payload: validated,
        ai_model: MODEL,
        ai_prompt_ver: NUTRITION_PROMPT_VERSION,
      }
    } catch (err) {
      lastErr = err
      if (isAnthropicBillingError(err)) {
        openBreaker()
        throw new Error('anthropic_billing_low')
      }
      console.warn(`[nutrition-generator] attempt ${attempt + 1} failed`, err instanceof Error ? err.message : err)
    }
  }
  throw new Error(`nutrition generation failed after ${MAX_RETRIES} retries: ${String(lastErr)}`)
}

function sumPlanMacros(plan: PlanResponse) {
  // Schema: days[].meals[].options[].foods[]. Cada dia tem 5 refeicoes,
  // cada refeicao tem 1-3 opcoes. Pegamos a primeira opcao como representativa
  // do dia (target diario), e tiramos a media das 7 dias.
  let kcal = 0, protein_g = 0, carbs_g = 0, fat_g = 0
  for (const day of plan.days) {
    for (const meal of day.meals) {
      const opt = meal.options[0]
      if (!opt) continue
      for (const food of opt.foods) {
        kcal += food.kcal
        protein_g += food.p
        carbs_g += food.c
        fat_g += food.f
      }
    }
  }
  const days = plan.days.length || 1
  return {
    kcal: Math.round(kcal / days),
    protein_g: Math.round(protein_g / days),
    carb_g: Math.round(carbs_g / days),
    fat_g: Math.round(fat_g / days),
  }
}

function computeMacroDrift(
  actual: { kcal: number; protein_g: number; carb_g: number; fat_g: number },
  target: { kcal: number; protein_g: number; carb_g: number; fat_g: number },
) {
  const fields = ['kcal', 'protein_g', 'carb_g', 'fat_g'] as const
  let maxDeviation = 0
  let worstField: (typeof fields)[number] = 'kcal'
  for (const f of fields) {
    const dev = Math.abs(actual[f] - target[f]) / target[f]
    if (dev > maxDeviation) {
      maxDeviation = dev
      worstField = f
    }
  }
  return { maxDeviation, worstField }
}
