import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/server';
import {
  getSession,
  listSessionMessages,
  appendMessage,
  isLimitReached,
  transitionToReview,
} from '@/lib/marketplace/tbyb';
import { isAnthropicBillingError, isBreakerOpen, openBreaker } from '@/lib/apex/_shared/billing-guard';

const Body = z.object({
  session_id: z.string().uuid(),
  message: z.string().min(1).max(4000),
});

const SYSTEM_PROMPT = `Você é Apex, mediador de saúde no app Apexy.

Você está em uma sessão "Try-before-you-buy": o paciente está conhecendo um profissional ANTES de decidir agendar consulta paga.

OBJETIVO da sessão:
- Entender o objetivo/dores do paciente
- Explicar a abordagem do profissional (com base em informações públicas)
- Antecipar dúvidas comuns
- Ajudar o paciente a decidir se quer ou não agendar

NÃO:
- Não dê diagnóstico
- Não prescreva nada
- Não invente sobre o profissional (só use info passada)
- Não force agendamento — quem decide é o paciente

LIMITE: a sessão tem máx 10 mensagens do paciente OU 15min — quando bater o limite,
gere um resumo de 1-2 parágrafos pra o profissional revisar e decidir aprovar/recusar.
Você NÃO precisa indicar "estou gerando resumo" — o sistema cuida disso.

Responda em PT-BR, voz amigável e profissional, parágrafos curtos.`;

export async function POST(req: Request) {
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch (e) {
    return NextResponse.json({ error: 'invalid_body', details: String(e) }, { status: 400 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ error: 'api_key_not_configured' }, { status: 500 });

  const admin = createAdminClient();
  const session = await getSession(admin, body.session_id);
  if (!session) return NextResponse.json({ error: 'session_not_found' }, { status: 404 });

  if (session.status !== 'active') {
    return NextResponse.json(
      { error: 'session_not_active', status: session.status },
      { status: 409 },
    );
  }

  // Persiste mensagem do paciente PRIMEIRO
  await appendMessage(admin, session.id, 'patient', body.message);

  // Reload pra ter contagem atualizada
  const updatedSession = await getSession(admin, session.id);
  if (!updatedSession) {
    return NextResponse.json({ error: 'session_not_found' }, { status: 404 });
  }

  const limitReached = isLimitReached(updatedSession);
  const history = await listSessionMessages(admin, session.id);

  // Carrega contexto do doctor (info pública)
  const { data: doctor } = await admin
    .from('doctors_marketplace')
    .select(
      'profile_name, settings_tagline, settings_bio, settings_years_experience, settings_approach, tags',
    )
    .eq('id', session.doctor_id)
    .maybeSingle();

  const doctorTyped = doctor as
    | {
        profile_name?: string | null;
        settings_tagline?: string | null;
        settings_bio?: string | null;
        settings_years_experience?: number | null;
        settings_approach?: string | null;
        tags?: { label: string }[] | null;
      }
    | null;

  const doctorContext = doctorTyped
    ? `INFORMAÇÕES DO PROFISSIONAL:
Nome: ${doctorTyped.profile_name ?? ''}
${doctorTyped.settings_tagline ? `Tagline: ${doctorTyped.settings_tagline}` : ''}
${doctorTyped.settings_bio ? `Bio: ${doctorTyped.settings_bio}` : ''}
${doctorTyped.settings_years_experience ? `Anos de experiência: ${doctorTyped.settings_years_experience}` : ''}
${doctorTyped.settings_approach ? `Abordagem: ${doctorTyped.settings_approach}` : ''}
${doctorTyped.tags?.length ? `Tags: ${doctorTyped.tags.map((t) => t.label).join(', ')}` : ''}`
    : '';

  const messages = history.map((m) => ({
    role: m.role === 'patient' ? ('user' as const) : ('assistant' as const),
    content: m.content,
  }));

  const anthropic = new Anthropic({ apiKey });

  if (limitReached) {
    if (isBreakerOpen()) {
      return NextResponse.json({ error: 'ai_unavailable', detail: 'Apex temporariamente indisponível, tente em alguns minutos.' }, { status: 503 });
    }
    // Gera resumo + transita pra review
    const summaryPrompt = `${doctorContext}

SESSÃO CHEGOU AO LIMITE. Gere UM RESUMO de 1-2 parágrafos sobre a conversa pra o profissional revisar e decidir aprovar ou recusar este lead. Mencione: objetivo do paciente, principais perguntas/preocupações, "match" percebido com o profissional. NÃO dê recomendação de aprovar/recusar — só resumo neutro.`;

    let summary;
    try {
      summary = await anthropic.messages.create({
        model: process.env.APEX_MODEL ?? 'claude-sonnet-4-6',
        max_tokens: 512,
        system: SYSTEM_PROMPT,
        messages: [...messages, { role: 'user' as const, content: summaryPrompt }],
      });
    } catch (err) {
      if (isAnthropicBillingError(err)) {
        openBreaker();
        return NextResponse.json({ error: 'ai_unavailable' }, { status: 503 });
      }
      throw err;
    }

    const summaryText = summary.content
      .filter((c) => c.type === 'text')
      .map((c) => ('text' in c ? c.text : ''))
      .join('\n')
      .trim();

    await transitionToReview(admin, session.id, summaryText);
    await appendMessage(
      admin,
      session.id,
      'system',
      'Sessão chegou ao limite e foi enviada pra revisão do profissional. Você receberá uma resposta em até 24h.',
    );

    return NextResponse.json({
      reply:
        'Conversa concluída! Enviei um resumo pro profissional revisar — você recebe a decisão em até 24h.',
      status: 'review',
      limit_reached: true,
    });
  }

  // Resposta normal
  if (isBreakerOpen()) {
    return NextResponse.json({ error: 'ai_unavailable', detail: 'Apex temporariamente indisponível, tente em alguns minutos.' }, { status: 503 });
  }
  let response;
  try {
    response = await anthropic.messages.create({
      model: process.env.APEX_MODEL ?? 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: `${SYSTEM_PROMPT}\n\n${doctorContext}`,
      messages,
    });
  } catch (err) {
    if (isAnthropicBillingError(err)) {
      openBreaker();
      return NextResponse.json({ error: 'ai_unavailable' }, { status: 503 });
    }
    throw err;
  }

  const replyText = response.content
    .filter((c) => c.type === 'text')
    .map((c) => ('text' in c ? c.text : ''))
    .join('\n')
    .trim();

  await appendMessage(admin, session.id, 'apex', replyText);

  return NextResponse.json({
    reply: replyText,
    status: 'active',
    limit_reached: false,
    remaining: {
      messages: Math.max(0, updatedSession.max_messages - updatedSession.message_count),
    },
  });
}
