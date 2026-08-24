import Anthropic from '@anthropic-ai/sdk'
import { buildVoiceSystemPrompt, buildUserPrompt, type VoiceContext } from './voice'
import type { TriggerType, TriggerPayload } from './types'

const MODEL = 'claude-haiku-4-5-20251001'
const MAX_TOKENS = 200

let client: Anthropic | null = null

function getClient(): Anthropic {
  if (client) return client
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY not configured')
  client = new Anthropic({ apiKey })
  return client
}

export async function generateDraft(
  triggerType: TriggerType,
  payload: TriggerPayload,
  ctx: VoiceContext,
): Promise<string | null> {
  try {
    const system = buildVoiceSystemPrompt(ctx)
    const user = buildUserPrompt(triggerType, payload, ctx)
    const c = getClient()
    const response = await c.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system,
      messages: [{ role: 'user', content: user }],
    })

    const block = response.content[0]
    if (!block || block.type !== 'text') return null

    const text = block.text.trim()
    const cleaned = text.replace(/^["'](.*)["']$/, '$1').trim()
    if (!cleaned || cleaned.length > 1500) return null
    return cleaned
  } catch (err) {
    console.error('[spec-msg] generateDraft failed', err)
    return null
  }
}
