import Anthropic from '@anthropic-ai/sdk'
import type { InsightKind, InsightContextInput } from './types'
import {
  buildGreetingPrompt,
  buildWeightPrompt,
  buildAdherencePrompt,
  buildStreakPrompt,
} from './prompts'
import { isAnthropicBillingError, isBreakerOpen, openBreaker } from '../_shared/billing-guard'

const MAX_TOKENS_PER_KIND: Record<InsightKind, number> = {
  greeting: 60,
  weight: 80,
  adherence: 80,
  streak: 80,
}

const MODEL = 'claude-haiku-4-5-20251001'

let anthropicClient: Anthropic | null = null

function getClient(): Anthropic {
  if (anthropicClient) return anthropicClient
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY not configured')
  anthropicClient = new Anthropic({ apiKey })
  return anthropicClient
}

function getPromptForKind(kind: InsightKind, ctx: InsightContextInput): { system: string; user: string } {
  switch (kind) {
    case 'greeting': return buildGreetingPrompt(ctx)
    case 'weight': return buildWeightPrompt(ctx)
    case 'adherence': return buildAdherencePrompt(ctx)
    case 'streak': return buildStreakPrompt(ctx)
  }
}

/**
 * Gera 1 insight via Claude Haiku. Falha silenciosa: se a API der erro,
 * retorna null e o caller usa fallback. Custo: ~150 tokens (50 in + 100 out).
 */
export async function generateInsight(
  kind: InsightKind,
  ctx: InsightContextInput,
): Promise<string | null> {
  // Circuit breaker — se tivemos erro de billing recente, pula sem chamar API.
  // UI usa fallback (greeting) ou esconde o insight (outros).
  if (isBreakerOpen()) return null

  try {
    const { system, user } = getPromptForKind(kind, ctx)
    const client = getClient()
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS_PER_KIND[kind],
      system,
      messages: [{ role: 'user', content: user }],
    })

    const block = response.content[0]
    if (!block || block.type !== 'text') return null

    const text = block.text.trim()
    const cleaned = text.replace(/^["']([\s\S]*)["']$/, '$1').trim()
    if (!cleaned || cleaned.length > 500) return null
    return cleaned
  } catch (err) {
    if (isAnthropicBillingError(err)) {
      openBreaker()
      return null
    }
    // Outros erros (timeout, 5xx, network) — warn em vez de error pra não disparar
    // overlay vermelho do Next em dev. UI já lida com null.
    console.warn(`[apex-insights] generateInsight(${kind}) failed:`, err instanceof Error ? err.message : err)
    return null
  }
}

/**
 * Fallback estático quando IA falha — pra greeting é o "Bom dia, X" tradicional.
 * Pra outros insights, retorna null e a UI esconde o insight (gracefully).
 */
export function getFallback(kind: InsightKind, ctx: InsightContextInput): string | null {
  if (kind === 'greeting') {
    const period = ctx.hour < 12 ? 'Bom dia' : ctx.hour < 18 ? 'Boa tarde' : 'Boa noite'
    return `${period}, ${ctx.patientName.split(' ')[0]}`
  }
  return null
}
