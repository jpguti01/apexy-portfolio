// Apex Inline Q&A — paciente pausa vídeo no timestamp T e pergunta algo.
// Backend pega chunk do transcript ao redor de T e responde com Claude
// mantendo a persona Apex (PhD, PT-BR, evidência, sem floreio).

import Anthropic from '@anthropic-ai/sdk';
import { isAnthropicBillingError, isBreakerOpen, openBreaker } from '@/lib/apex/_shared/billing-guard';

const MODEL = 'claude-sonnet-4-6';
const MAX_TOKENS = 700;
const MAX_QUESTION_LEN = 500;

function makeClient(): Anthropic {
  const useGateway = !!process.env.AI_GATEWAY_API_KEY;
  return useGateway
    ? new Anthropic({
        baseURL: process.env.AI_GATEWAY_BASE_URL ?? 'https://ai-gateway.vercel.sh',
        apiKey: process.env.AI_GATEWAY_API_KEY,
      })
    : new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

function getModelName(): string {
  return process.env.AI_GATEWAY_API_KEY ? `anthropic/${MODEL}` : MODEL;
}

const SYSTEM_PROMPT = `Você é o **Apex**, copiloto inteligente da plataforma Apex (saúde, nutrição e treino).

Esta conversa acontece DENTRO de um tutorial em vídeo: o usuário pausou no timestamp informado e está perguntando algo sobre o trecho que estava assistindo.

Regras:
- Fala como colega PhD experiente, não como assistente genérico. Decisões diretas, raciocínio explícito, zero floreio.
- Português brasileiro, registro técnico-acessível. Nunca "olá!" ou "ótima pergunta".
- Use o trecho do transcript fornecido como contexto principal — referencie ele se relevante ("no que ela explicou ali sobre X...").
- Quantifique sempre que possível (não "bastante proteína" — sempre "1.8 g/kg").
- Se a pergunta sair completamente do escopo do vídeo, responda brevemente mas redirecione pro tema.
- Se não tiver evidência boa, diga "⚠ sem fonte verificada" em vez de inventar.
- Resposta curta: 2-4 frases. No máximo 5. O usuário vai voltar a assistir.
- Nunca dê diagnóstico médico, nunca monte dieta, nunca prescreva medicação. Esses casos: redirecione pro nutri/médico dele.`;

export type QnaResult =
  | {
      ok: true;
      answer: string;
      contextChunk: string;
      modelUsed: string;
      tokensIn: number | null;
      tokensOut: number | null;
    }
  | { ok: false; error: string };

export async function answerInlineQuestion(args: {
  question: string;
  tutorialTitle: string;
  tutorialDescription?: string | null;
  timestampSec: number;
  contextChunk: string;
}): Promise<QnaResult> {
  const question = (args.question ?? '').trim();
  if (!question) return { ok: false, error: 'empty_question' };
  if (question.length > MAX_QUESTION_LEN) {
    return { ok: false, error: 'question_too_long' };
  }
  if (isBreakerOpen()) return { ok: false, error: 'anthropic_breaker_open' };

  const client = makeClient();
  const model = getModelName();

  const minutes = Math.floor(args.timestampSec / 60);
  const seconds = Math.floor(args.timestampSec % 60).toString().padStart(2, '0');
  const tStr = `${minutes}:${seconds}`;

  const userMsg =
    `Tutorial: "${args.tutorialTitle}"` +
    (args.tutorialDescription ? `\nDescrição: ${args.tutorialDescription}` : '') +
    `\n\n[Trecho do transcript próximo a ${tStr}]:\n"""\n${args.contextChunk || '(transcript não disponível)'}\n"""\n\n` +
    `Pergunta do usuário (pausou em ${tStr}): ${question}`;

  try {
    const res = await client.messages.create({
      model,
      max_tokens: MAX_TOKENS,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMsg }],
    });

    const textBlock = res.content.find((b) => b.type === 'text');
    if (!textBlock || textBlock.type !== 'text') {
      return { ok: false, error: 'no_text_block' };
    }

    return {
      ok: true,
      answer: textBlock.text.trim(),
      contextChunk: args.contextChunk,
      modelUsed: model,
      tokensIn: res.usage?.input_tokens ?? null,
      tokensOut: res.usage?.output_tokens ?? null,
    };
  } catch (err) {
    if (isAnthropicBillingError(err)) {
      openBreaker();
      return { ok: false, error: 'anthropic_billing' };
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'qna_failed',
    };
  }
}
