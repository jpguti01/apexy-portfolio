import Anthropic from '@anthropic-ai/sdk'
import { buildWorkoutPrompt, WORKOUT_PROMPT_VERSION } from './ai-prompt'
import { WorkoutPlanSchema, type WorkoutPlan } from './ai-schema'
import type { Signature } from '@/lib/plans/signature'
import { isAnthropicBillingError, isBreakerOpen, openBreaker } from '@/lib/apex/_shared/billing-guard'

const MAX_RETRIES = 3
const MODEL = 'claude-sonnet-4-6'

export type GenerateResult = {
  payload: WorkoutPlan
  ai_model: string
  ai_prompt_ver: string
}

export async function generateWorkoutPlan(
  sig: Signature,
  params?: { equipment?: string },
): Promise<GenerateResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY missing')
  if (isBreakerOpen()) throw new Error('anthropic_billing_breaker_open')

  const client = new Anthropic({ apiKey })
  const prompt = buildWorkoutPrompt(sig, params)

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
      const validated = WorkoutPlanSchema.parse(parsed)

      return {
        payload: validated,
        ai_model: MODEL,
        ai_prompt_ver: WORKOUT_PROMPT_VERSION,
      }
    } catch (err) {
      lastErr = err
      if (isAnthropicBillingError(err)) {
        openBreaker()
        throw new Error('anthropic_billing_low')
      }
      console.warn(`[workout-generator] attempt ${attempt + 1} failed`, err instanceof Error ? err.message : err)
    }
  }
  throw new Error(`workout generation failed after ${MAX_RETRIES} retries: ${String(lastErr)}`)
}
