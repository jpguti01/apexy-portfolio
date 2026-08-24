import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { requireRoleApi } from '@/lib/auth/require';
import { checkContentDraftRateLimit } from '@/lib/apex/doctor/rate-limits';
import { createAdminClient } from '@/lib/supabase/server';

const Body = z.object({
  kind: z.enum(['blog', 'recipe', 'workout']),
  briefing: z.string().min(10).max(2000),
  options: z
    .object({
      tone: z.enum(['profissional', 'didatico', 'conversacional']).optional(),
      length: z.enum(['curto', 'medio', 'longo']).optional(),
    })
    .optional(),
});

const SYSTEM_PROMPT = `Você é Apex, assistente de IA pra profissionais de saúde no app Apexy.

Sua missão agora: gerar rascunho de conteúdo profissional baseado no briefing do especialista.

REGRAS:
- Sempre rotule o output como rascunho. No body_md do blog, finalize com a linha: "*Rascunho gerado com IA. Revise antes de publicar.*"
- Português BR, voz ativa.
- NUNCA invente evidência específica (não cite estudos com ano/instituição que você não pode verificar).
- NÃO faça claim médico definitivo. Use "pode auxiliar", "estudos sugerem", "pacientes que".
- NÃO mencione medicamentos específicos com dosagem (mg/dose/posologia).

POR KIND:
- blog: intro com gancho + 3-5 sub-headings + conclusão com CTA implícito ("agende uma consulta"). 400-800 palavras.
- recipe: título imperativo, descrição 1-2 linhas, ingredientes com gramatura precisa, máx 8 passos numerados, macros estimadas.
- workout: título descritivo, exercícios em ordem aquecimento → composto → isolamento → finisher, sets/reps/rest cada um, linha "progressão sugerida" no fim.

Responda em texto markdown direto pro doctor — não use tools. O frontend captura o texto e aplica nos campos do editor.`;

export async function POST(req: Request) {
  const auth = await requireRoleApi(['doctor']);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.status === 401 ? 'Não autorizado' : 'Acesso negado' },
      { status: auth.status },
    );
  }
  const profile = auth.ctx.profile;

  // Kill switch: feature flag apex_content_domain_enabled (default ON quando
  // sem entry). Permite desligar geração de rascunho IA de conteúdo sem deploy.
  {
    const admin = createAdminClient();
    const { data: flag } = await admin
      .from('feature_flags')
      .select('enabled_globally')
      .eq('key', 'apex_content_domain_enabled')
      .maybeSingle();
    if (flag && flag.enabled_globally === false) {
      return NextResponse.json({ error: 'feature_disabled' }, { status: 403 });
    }
  }

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch (e) {
    return NextResponse.json({ error: 'invalid_body', details: String(e) }, { status: 400 });
  }

  // Rate limit (20/dia + 5/h por doctor profile)
  const rl = await checkContentDraftRateLimit(profile.id);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: 'rate_limit_exceeded',
        reason: rl.reason,
        reset_at: rl.resetAt,
      },
      { status: 429 },
    );
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'api_key_not_configured' }, { status: 500 });
  }

  const anthropic = new Anthropic({ apiKey });
  const model = process.env.APEX_MODEL ?? 'claude-sonnet-4-6';

  const userPrompt = `Tipo de conteúdo: ${body.kind}
Briefing: ${body.briefing}
Tom: ${body.options?.tone ?? 'profissional'}
Tamanho: ${body.options?.length ?? 'medio'}

Gere o rascunho.`;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const response = anthropic.messages.stream({
          model,
          max_tokens: 4096,
          system: SYSTEM_PROMPT,
          messages: [{ role: 'user', content: userPrompt }],
        });

        for await (const event of response) {
          if (
            event.type === 'content_block_delta' &&
            event.delta.type === 'text_delta'
          ) {
            const sse = `data: ${JSON.stringify({ type: 'text', delta: event.delta.text })}\n\n`;
            controller.enqueue(encoder.encode(sse));
          }
        }

        const finalMessage = await response.finalMessage();
        const textContent = finalMessage.content.find((c) => c.type === 'text');
        const fullText =
          textContent && 'text' in textContent ? textContent.text : '';

        // Audit log — schema real: profile_id + tool_name + scope ('general' aceito; 'content' não está na CHECK).
        try {
          const admin = createAdminClient();
          await admin.from('apex_audit').insert({
            profile_id: profile.id,
            role: profile.role,
            scope: 'general',
            tool_name: 'escrever_rascunho',
            tool_input: {
              kind: body.kind,
              briefing_chars: body.briefing.length,
              tone: body.options?.tone ?? null,
              length: body.options?.length ?? null,
            },
            result_text: `Rascunho ${body.kind} gerado (${fullText.length} chars). Tokens in=${finalMessage.usage.input_tokens} out=${finalMessage.usage.output_tokens}.`.slice(
              0,
              2000,
            ),
            success: true,
            entity_type: null,
            entity_id: null,
          });
        } catch (auditErr) {
          console.warn('[apex/draft] audit log failed', auditErr);
        }

        const sseFinal = `data: ${JSON.stringify({ type: 'final', text: fullText })}\n\n`;
        controller.enqueue(encoder.encode(sseFinal));
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'stream_error';
        const sseErr = `data: ${JSON.stringify({ type: 'error', message: msg })}\n\n`;
        try {
          controller.enqueue(encoder.encode(sseErr));
        } catch {
          /* ignore */
        }
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
