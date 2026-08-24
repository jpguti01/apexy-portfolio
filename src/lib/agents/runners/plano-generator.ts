// Plano alimentar generator via Claude — usado pelo runner rascunho_plano
// on-demand. Recebe patient context e gera plan draft estruturado (4-5 refeições).
//
// Não persiste — só retorna o markdown + JSON estruturado. Persistência
// fica com o caller (cria approval kind='plan_draft').

import Anthropic from '@anthropic-ai/sdk';
import { isAnthropicBillingError, isBreakerOpen, openBreaker } from '@/lib/apex/_shared/billing-guard';

const MODEL = 'claude-sonnet-4-6';
const MAX_TOKENS = 2500;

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

export interface PatientContext {
  name: string | null;
  ageYears: number | null;
  sex: 'M' | 'F' | 'O' | null;
  heightCm: number | null;
  weightKg: number | null;
  goal: 'emagrecimento' | 'hipertrofia' | 'manutencao' | 'performance' | string | null;
  restrictions: string[] | null;
  preferences: string | null;
  historySummary?: string | null;
  activityLevel: string | null;
  targetKcal: number | null;
}

export interface PlanDraft {
  markdown: string;
  json: {
    target_kcal: number;
    target_macros: { protein_g: number; carb_g: number; fat_g: number };
    meals: Array<{
      slot: 'cafe' | 'lanche' | 'almoco' | 'jantar' | 'ceia';
      time: string;
      title: string;
      items: Array<{ name: string; qty_g: number }>;
      estimated_kcal: number;
    }>;
  };
}

const SYSTEM_PROMPT = `Você é um nutricionista clínico sênior gerando RASCUNHO de plano alimentar pra um colega revisar.

Regras estritas:
- Português brasileiro, registro técnico-acessível
- Plano com 4-5 refeições (café, lanche, almoço, jantar, opcional ceia)
- Cada refeição: 2-4 itens com nome + qty_g + estimativa kcal
- Macros target seguem heurística:
  - emagrecimento: déficit 15-20% do TDEE estimado, 1.8-2.2 g/kg proteína
  - hipertrofia: superávit 10%, 1.8-2.0 g/kg proteína
  - manutencao: TDEE flat, 1.6 g/kg proteína
  - performance: TDEE + 200kcal, 1.6-1.8 g/kg
- RESPEITE restrições: se "lactose", zero laticínios; se "vegano", zero animal; etc
- Itens **reais** brasileiros (arroz, feijão, ovo, frango, banana, aveia, etc — não invente)
- TDEE estimado por Mifflin-St Jeor: (10×W + 6.25×H - 5×A + s) × atividade

⚠ CRÍTICO: você está gerando RASCUNHO. O nutricionista colega VAI revisar antes de mandar pro paciente. Seja conservador.

Output: APENAS JSON válido neste formato exato, sem markdown:
{
  "target_kcal": 2200,
  "target_macros": { "protein_g": 165, "carb_g": 220, "fat_g": 73 },
  "meals": [
    {
      "slot": "cafe",
      "time": "07:00",
      "title": "Café da manhã proteico",
      "items": [
        { "name": "Ovos mexidos", "qty_g": 100 },
        { "name": "Pão integral", "qty_g": 50 },
        { "name": "Banana", "qty_g": 100 }
      ],
      "estimated_kcal": 410
    }
  ]
}`;

export type PlanGenResult =
  | { ok: true; draft: PlanDraft }
  | { ok: false; error: string };

export async function generatePlanDraft(ctx: PatientContext): Promise<PlanGenResult> {
  if (isBreakerOpen()) return { ok: false, error: 'anthropic_breaker_open' };

  const client = makeClient();
  const model = getModelName();

  const userMsg = `Paciente: ${ctx.name ?? 'sem nome'}
Idade: ${ctx.ageYears ?? '?'} anos · Sexo: ${ctx.sex ?? '?'}
Altura: ${ctx.heightCm ?? '?'} cm · Peso: ${ctx.weightKg ?? '?'} kg
Objetivo: ${ctx.goal ?? 'não declarado'}
Atividade: ${ctx.activityLevel ?? '?'}
Restrições: ${ctx.restrictions?.length ? ctx.restrictions.join(', ') : 'nenhuma'}
Preferências: ${ctx.preferences ?? 'nenhuma'}
Contexto recente: ${ctx.historySummary ?? 'sem histórico recente estruturado'}
${ctx.targetKcal ? `Target kcal sugerido: ${ctx.targetKcal}` : ''}

Gere o plano em JSON.`;

  let raw: string;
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
    raw = textBlock.text;
  } catch (err) {
    if (isAnthropicBillingError(err)) {
      openBreaker();
      return { ok: false, error: 'anthropic_billing' };
    }
    return { ok: false, error: err instanceof Error ? err.message : 'gen_failed' };
  }

  // Parse JSON
  let parsed: PlanDraft['json'];
  try {
    const trimmed = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('no JSON found');
    parsed = JSON.parse(match[0]);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'parse_failed' };
  }

  // Validação leve
  if (!Array.isArray(parsed.meals) || parsed.meals.length < 3 || parsed.meals.length > 6) {
    return { ok: false, error: 'invalid_meals_count' };
  }

  const markdown = renderPlanMarkdown(ctx, parsed);
  return { ok: true, draft: { markdown, json: parsed } };
}

function renderPlanMarkdown(ctx: PatientContext, plan: PlanDraft['json']): string {
  const lines: string[] = [];
  lines.push(`# Rascunho de plano alimentar — ${ctx.name ?? 'Paciente'}`);
  lines.push('');
  lines.push(`**Target:** ${plan.target_kcal} kcal · ${plan.target_macros.protein_g}P / ${plan.target_macros.carb_g}C / ${plan.target_macros.fat_g}G`);
  if (ctx.goal) lines.push(`**Objetivo:** ${ctx.goal}`);
  if (ctx.restrictions?.length) lines.push(`**Restrições:** ${ctx.restrictions.join(', ')}`);
  lines.push('');

  for (const meal of plan.meals) {
    lines.push(`## ${meal.time} · ${meal.title}`);
    for (const item of meal.items) {
      lines.push(`- ${item.qty_g}g ${item.name}`);
    }
    lines.push(`*≈ ${meal.estimated_kcal} kcal*`);
    lines.push('');
  }

  lines.push('---');
  lines.push('⚠ **Rascunho gerado por IA**. Revise valores, itens e quantidades antes de aprovar pro paciente.');
  return lines.join('\n');
}
