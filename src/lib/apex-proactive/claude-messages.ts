// src/lib/apex-proactive/claude-messages.ts
//
// Helpers de geracao de mensagens via Claude API para o Apex Coach Proativo.
// Cada funcao tenta renderizar via LLM e tem fallback determinístico se a API
// falhar ou retornar JSON invalido — assim o cron/hook nunca quebra por causa
// do Claude.
import Anthropic from '@anthropic-ai/sdk';
import { isAnthropicBillingError, isBreakerOpen, openBreaker } from '@/lib/apex/_shared/billing-guard';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export interface RecapContext {
  profileName: string;
  weightStart: number | null;
  weightEnd: number | null;
  checkinsCount: number;
  trainingsDone: number;
  achievementsUnlocked: string[];
  streakEnd: number;
}

export async function renderWeeklyRecap(
  ctx: RecapContext,
): Promise<{ title: string; body: string; cta_label: string; cta_href: string }> {
  const prompt = `Voce eh o Apex, coach do usuario no app Apexy. Gere um recap semanal curto (maximo 3 frases) em pt-BR, tom caloroso e especifico, para ${ctx.profileName}.
Dados:
- check-ins na semana: ${ctx.checkinsCount}
- treinos feitos: ${ctx.trainingsDone}
- peso inicio da semana: ${ctx.weightStart ?? 'nao informado'}
- peso fim da semana: ${ctx.weightEnd ?? 'nao informado'}
- streak atual: ${ctx.streakEnd}
- conquistas: ${ctx.achievementsUnlocked.join(', ') || 'nenhuma'}

Responda EXATAMENTE em JSON valido: { "title": "...", "body": "..." }. Nada alem disso.`;

  const fallback = {
    title: 'Seu resumo da semana',
    body: `${ctx.profileName}, voce fez ${ctx.checkinsCount} check-ins e ${ctx.trainingsDone} treinos essa semana.`,
    cta_label: 'Ver progresso',
    cta_href: '/progresso',
  };
  if (isBreakerOpen()) return fallback;

  try {
    const resp = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 400,
      messages: [{ role: 'user', content: prompt }],
    });
    const text = resp.content
      .filter((c): c is Extract<typeof c, { type: 'text' }> => c.type === 'text')
      .map((c) => c.text)
      .join('');
    const json = JSON.parse(text) as { title: string; body: string };
    if (typeof json.title !== 'string' || typeof json.body !== 'string') throw new Error('invalid_shape');
    return { title: json.title, body: json.body, cta_label: 'Ver progresso', cta_href: '/progresso' };
  } catch (err) {
    if (isAnthropicBillingError(err)) openBreaker();
    else console.warn('[apex-proativo] renderWeeklyRecap fallback:', err instanceof Error ? err.message : err);
    return fallback;
  }
}

export interface ReactionContext {
  mood: number;
  sleep?: number | null;
  trained?: boolean | null;
}

export async function renderEmpathicReaction(
  profileName: string,
  payload: ReactionContext,
): Promise<{ title: string; body: string }> {
  const prompt = `Voce eh o Apex. Usuario ${profileName} acabou de fazer check-in com mood baixo (${payload.mood}/5). Sono: ${payload.sleep ?? 'n/a'}h. Treinou: ${payload.trained ? 'sim' : 'nao'}. Escreva uma resposta curta (max 2 frases), empatica, especifica, em pt-BR. Responda EXATAMENTE em JSON valido: {"title":"...","body":"..."}`;

  const fallback = { title: 'Tamo junto', body: `${profileName}, hoje pesou. Tudo bem pausar — volto a te chamar amanha.` };
  if (isBreakerOpen()) return fallback;

  try {
    const resp = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 200,
      messages: [{ role: 'user', content: prompt }],
    });
    const text = resp.content
      .filter((c): c is Extract<typeof c, { type: 'text' }> => c.type === 'text')
      .map((c) => c.text)
      .join('');
    const json = JSON.parse(text) as { title: string; body: string };
    if (typeof json.title !== 'string' || typeof json.body !== 'string') throw new Error('invalid_shape');
    return json;
  } catch (err) {
    if (isAnthropicBillingError(err)) openBreaker();
    else console.warn('[apex-proativo] renderEmpathicReaction fallback:', err instanceof Error ? err.message : err);
    return fallback;
  }
}
