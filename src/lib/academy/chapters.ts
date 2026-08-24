// Claude auto-chapter generator — recebe transcript + duration, retorna chapter array.
// Reusa o circuit-breaker do Apex Multi-Domain Agent.

import Anthropic from '@anthropic-ai/sdk';
import { isAnthropicBillingError, isBreakerOpen, openBreaker } from '@/lib/apex/_shared/billing-guard';

const MODEL = 'claude-sonnet-4-6';
const MAX_TOKENS = 1500;

export type GeneratedChapter = {
  title: string;
  slug: string;
  start_sec: number;
  end_sec: number;
};

export type ChapterGenResult =
  | { ok: true; chapters: GeneratedChapter[]; raw: string }
  | { ok: false; error: string };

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

const SYSTEM_PROMPT = `Você é um editor sênior de conteúdo educacional em saúde, nutrição e treino. Sua tarefa: dividir um transcript de vídeo tutorial em capítulos lógicos.

Regras estritas:
- Idioma do tutorial: português brasileiro
- Mínimo 2 capítulos, máximo 8
- Cada capítulo deve ter ≥30 segundos de duração
- Títulos curtos (max 50 chars), tom direto, sem emojis, sem ponto final
- Cubra 100% da duração — primeiro chapter começa em 0, último termina na duração total
- start_sec sempre menor que end_sec, capítulos consecutivos (sem gap)
- slug em kebab-case ASCII (sem acentos)

Responda APENAS com JSON válido, sem markdown fences, neste formato exato:
{
  "chapters": [
    { "title": "Introdução ao tema", "slug": "introducao", "start_sec": 0, "end_sec": 45 },
    { "title": "Passo 1: avaliação inicial", "slug": "passo-1-avaliacao", "start_sec": 45, "end_sec": 180 }
  ]
}`;

function slugify(s: string): string {
  return s
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 60);
}

function extractJson(raw: string): unknown {
  const trimmed = raw.trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  const match = trimmed.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('no JSON object found in response');
  return JSON.parse(match[0]);
}

export function validateChapters(raw: unknown, durationSec: number): GeneratedChapter[] {
  if (!raw || typeof raw !== 'object') throw new Error('not an object');
  const obj = raw as { chapters?: unknown };
  if (!Array.isArray(obj.chapters)) throw new Error('chapters not array');
  if (obj.chapters.length < 1 || obj.chapters.length > 12) {
    throw new Error('chapters count out of range');
  }
  const out: GeneratedChapter[] = [];
  let cursor = 0;
  for (const c of obj.chapters) {
    if (!c || typeof c !== 'object') throw new Error('chapter not object');
    const ch = c as Record<string, unknown>;
    const title = typeof ch.title === 'string' ? ch.title.trim().slice(0, 80) : '';
    if (!title) throw new Error('chapter missing title');
    const startRaw = Number(ch.start_sec);
    const endRaw = Number(ch.end_sec);
    if (!Number.isFinite(startRaw) || !Number.isFinite(endRaw)) {
      throw new Error('chapter missing start/end');
    }
    const start = Math.max(0, Math.floor(startRaw));
    const end = Math.min(Math.floor(durationSec || endRaw + 1), Math.floor(endRaw));
    if (end <= start) throw new Error('chapter end <= start');
    if (start < cursor - 2) throw new Error('chapters overlap or out of order');
    const slugIn = typeof ch.slug === 'string' && ch.slug ? ch.slug : slugify(title);
    out.push({ title, slug: slugify(slugIn), start_sec: start, end_sec: end });
    cursor = end;
  }
  if (out.length === 0) throw new Error('no valid chapters');
  return out;
}

export async function generateChapters(
  transcript: string,
  durationSec: number,
  options?: { tutorialTitle?: string }
): Promise<ChapterGenResult> {
  if (!transcript || transcript.length < 50) {
    return { ok: false, error: 'transcript_too_short' };
  }
  if (isBreakerOpen()) {
    return { ok: false, error: 'anthropic_breaker_open' };
  }

  const client = makeClient();
  const titleHint = options?.tutorialTitle ? `Título do vídeo: "${options.tutorialTitle}"\n\n` : '';

  const userPrompt =
    `${titleHint}Duração total: ${Math.floor(durationSec)} segundos.\n\n` +
    `Transcript:\n"""\n${transcript.slice(0, 24000)}\n"""\n\n` +
    `Gere os capítulos seguindo as regras do system prompt. Cubra 0..${Math.floor(durationSec)} segundos.`;

  try {
    const res = await client.messages.create({
      model: getModelName(),
      max_tokens: MAX_TOKENS,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userPrompt }],
    });

    const textBlock = res.content.find((b) => b.type === 'text');
    if (!textBlock || textBlock.type !== 'text') {
      return { ok: false, error: 'no_text_block' };
    }
    const raw = textBlock.text;
    const parsed = extractJson(raw);
    const chapters = validateChapters(parsed, durationSec);
    return { ok: true, chapters, raw };
  } catch (err) {
    if (isAnthropicBillingError(err)) {
      openBreaker();
      return { ok: false, error: 'anthropic_billing' };
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'chapter_generation_failed',
    };
  }
}
