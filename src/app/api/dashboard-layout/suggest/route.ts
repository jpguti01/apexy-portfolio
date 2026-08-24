// Apex AI Layout Suggest endpoint.
//
// User aperta botão "Sugestão da IA" no pill superior → POST /suggest.
// Server analisa comportamento recente do paciente (últimas N interações
// com painéis via apex_audit) e usa Claude pra recomendar preset + razão.
//
// Free fast path: Claude Haiku 4-5 (cheap, ~$0.001 por sugestão).

import { NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { createAdminClient, createClient } from '@/lib/supabase/server'
import { isAnthropicBillingError, isBreakerOpen, openBreaker } from '@/lib/apex/_shared/billing-guard'
import { listPresets } from '@/lib/cockpit/edit-mode'

export const maxDuration = 30
export const runtime = 'nodejs'

const useGateway = !!process.env.AI_GATEWAY_API_KEY
const MODEL = useGateway ? 'anthropic/claude-haiku-4-5' : 'claude-haiku-4-5'

interface SuggestResponse {
  presetId: string
  reason: string
  cached?: boolean
}

function buildClient(): Anthropic {
  return useGateway
    ? new Anthropic({
        baseURL: process.env.AI_GATEWAY_BASE_URL ?? 'https://ai-gateway.vercel.sh',
        apiKey: process.env.AI_GATEWAY_API_KEY,
      })
    : new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
}

export async function POST(): Promise<NextResponse> {
  const sb = await createClient()
  const {
    data: { user },
  } = await sb.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  if (!process.env.ANTHROPIC_API_KEY && !process.env.AI_GATEWAY_API_KEY) {
    return NextResponse.json({ error: 'missing_credentials' }, { status: 500 })
  }

  if (isBreakerOpen()) {
    return NextResponse.json(
      { error: 'billing_breaker_open', message: 'IA temporariamente indisponível' },
      { status: 503 },
    )
  }

  const { data: profileRaw } = await sb.from('profiles').select('id').eq('user_id', user.id).maybeSingle()
  const profile = profileRaw as { id: string } | null
  if (!profile) return NextResponse.json({ error: 'profile_not_found' }, { status: 404 })

  // Pega últimas 50 interações apex_audit pra ter contexto de comportamento
  const admin = createAdminClient()
  const { data: auditRaw } = await admin
    .from('apex_audit')
    .select('tool_name, scope, created_at')
    .eq('profile_id', profile.id)
    .order('created_at', { ascending: false })
    .limit(50)

  type AuditLite = { tool_name: string; scope: string; created_at: string }
  const audit = (auditRaw as AuditLite[] | null) ?? []

  // Conta por scope/tool — sinal de uso
  const scopeCounts = new Map<string, number>()
  const toolCounts = new Map<string, number>()
  for (const r of audit) {
    scopeCounts.set(r.scope, (scopeCounts.get(r.scope) ?? 0) + 1)
    toolCounts.set(r.tool_name, (toolCounts.get(r.tool_name) ?? 0) + 1)
  }
  const topScopes = Array.from(scopeCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
  const topTools = Array.from(toolCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)

  const hourBR = new Date().getHours()
  const presetsList = listPresets()
    .map((p) => `- ${p.id} (${p.name}): ${p.description}`)
    .join('\n')

  const systemPrompt = `Você é o Apex AI Layout Coach. Analise o comportamento de um paciente do app de saúde Apexy e sugira o layout do dashboard /hoje mais adequado.

PRESETS DISPONÍVEIS:
${presetsList}

REGRAS:
1. Responda APENAS JSON: {"presetId":"<id>","reason":"<frase curta em pt-BR, max 90 chars>"}
2. presetId DEVE ser um dos listados acima (minimal/treino/recovery/nutri).
3. reason deve ser PESSOAL, baseado no comportamento. Sem ser robótico.
4. Considere o horário (hour_local = ${hourBR}) — manhã treino, almoço nutri, noite recovery.
5. Se sem dados claros, default = "minimal" com razão "comece simples".`

  const userPrompt = `COMPORTAMENTO RECENTE DO PACIENTE:
top_scopes (últimas 50 ações): ${topScopes.map(([s, c]) => `${s}=${c}`).join(', ') || 'nenhum'}
top_tools: ${topTools.map(([t, c]) => `${t}=${c}`).join(', ') || 'nenhum'}
total_actions: ${audit.length}

Recomende preset + razão.`

  try {
    const client = buildClient()
    const resp = await client.messages.create({
      model: MODEL,
      max_tokens: 200,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    })
    const raw = resp.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('')
      .trim()

    // Parse JSON tolerante (extract first {...})
    const jsonMatch = raw.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      return NextResponse.json({ presetId: 'minimal', reason: 'comece simples' } satisfies SuggestResponse)
    }
    const parsed = JSON.parse(jsonMatch[0]) as Partial<SuggestResponse>
    const valid = listPresets().some((p) => p.id === parsed.presetId)
    if (!valid || !parsed.reason) {
      return NextResponse.json({ presetId: 'minimal', reason: 'comece simples' } satisfies SuggestResponse)
    }
    // Audit log
    await admin.from('apex_audit').insert({
      profile_id: profile.id,
      scope: 'dashboard',
      tool_name: 'layout_ai_suggest',
      tool_input: { presetId: parsed.presetId, hourBR, analyzed_n: audit.length },
      success: true,
    })
    return NextResponse.json({
      presetId: parsed.presetId as string,
      reason: parsed.reason.slice(0, 120),
    } satisfies SuggestResponse)
  } catch (err) {
    if (isAnthropicBillingError(err)) {
      openBreaker()
      return NextResponse.json({ error: 'billing_low' }, { status: 503 })
    }
    const msg = err instanceof Error ? err.message : String(err)
    return NextResponse.json({ error: 'ai_failed', detail: msg.slice(0, 200) }, { status: 500 })
  }
}
