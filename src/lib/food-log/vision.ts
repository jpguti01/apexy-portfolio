import Anthropic from '@anthropic-ai/sdk'
import type { VisionAnalysis, Confidence, MealSlot } from './types'
import { modelIdFor } from './limits'
import { isAnthropicBillingError, isBreakerOpen, openBreaker } from '@/lib/apex/_shared/billing-guard'

const ALLOWED_CONFIDENCE: readonly Confidence[] = ['high', 'medium', 'low'] as const
const ALLOWED_MEAL_SLOTS: readonly MealSlot[] = ['cafe', 'almoco', 'lanche', 'jantar', 'outro'] as const

const SYSTEM_PROMPT = `Você é o Apex, especialista em nutrição brasileira. Analise a foto do prato e retorne APENAS JSON válido no formato:

{
  "items": [
    {
      "name": "Nome do alimento em português brasileiro, sem marca",
      "quantity_g": <número>,
      "kcal": <número>,
      "protein_g": <número>,
      "carb_g": <número>,
      "fat_g": <número>
    }
  ],
  "confidence": "high" | "medium" | "low",
  "meal_slot": "cafe" | "almoco" | "lanche" | "jantar" | "outro"
}

Regras:
- Use nomes comuns brasileiros (ex: "Arroz branco", não "Oryza sativa")
- Estime quantidades em gramas pela porção visível no prato
- confidence "high" = prato claro, alimentos bem visíveis. "medium" = alguma ambiguidade. "low" = foto ruim ou muita dúvida
- Se não há comida, retorne {"items": [], "confidence": "low", "meal_slot": "outro"}
- NUNCA adicione markdown, comentários ou texto fora do JSON
- meal_slot é seu palpite (usuário pode corrigir)`

export function buildVisionPrompt(): string {
  return SYSTEM_PROMPT
}

export function parseVisionResponse(raw: string): VisionAnalysis {
  const stripped = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim()

  let parsed: unknown
  try {
    parsed = JSON.parse(stripped)
  } catch (err) {
    throw new Error(`Falha ao parsear resposta Vision: ${(err as Error).message}`)
  }

  const obj = parsed as Record<string, unknown>
  const itemsRaw = Array.isArray(obj.items) ? (obj.items as Record<string, unknown>[]) : []

  const items = itemsRaw.map((it) => ({
    name: String(it.name ?? '').trim() || 'Item desconhecido',
    quantity_g: numberOr(it.quantity_g, 0),
    kcal: numberOr(it.kcal, 0),
    protein_g: numberOr(it.protein_g, 0),
    carb_g: numberOr(it.carb_g, 0),
    fat_g: numberOr(it.fat_g, 0),
  }))

  const rawConfidence = String(obj.confidence ?? 'low').toLowerCase() as Confidence
  const confidence = ALLOWED_CONFIDENCE.includes(rawConfidence) ? rawConfidence : 'low'

  const rawSlot = String(obj.meal_slot ?? 'outro').toLowerCase() as MealSlot
  const meal_slot = ALLOWED_MEAL_SLOTS.includes(rawSlot) ? rawSlot : 'outro'

  return { items, confidence, meal_slot }
}

function numberOr(v: unknown, fallback: number): number {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) && n >= 0 ? n : fallback
}

interface AnalyzeArgs {
  imageBase64: string
  mediaType: 'image/jpeg' | 'image/png' | 'image/webp'
  model: 'haiku' | 'sonnet'
}

export async function analyzeWithVision(args: AnalyzeArgs): Promise<VisionAnalysis> {
  if (isBreakerOpen()) {
    throw new Error('anthropic_breaker_open')
  }
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  let response
  try {
    response = await anthropic.messages.create({
      model: modelIdFor(args.model),
      max_tokens: 800,
      temperature: 0.2,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: args.mediaType, data: args.imageBase64 },
            },
            { type: 'text', text: 'Analise essa refeição e retorne APENAS o JSON.' },
          ],
        },
      ],
    })
  } catch (err) {
    if (isAnthropicBillingError(err)) {
      openBreaker()
      throw new Error('anthropic_billing')
    }
    throw err
  }

  const text = response.content[0].type === 'text' ? response.content[0].text : ''
  return parseVisionResponse(text)
}
