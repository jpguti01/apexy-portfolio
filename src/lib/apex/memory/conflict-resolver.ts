// Apex Memory Conflict Resolver
//
// Quando nova memória é extraída, checa se contradiz alguma existing do mesmo
// paciente. Usa Haiku 4.5 (barato) pra decidir. 3 kinds de resolução:
//
// - contradiction: fato direto incompatível (ex: "vegetariano" → "voltou a comer carne")
// - update: refinamento da info anterior (ex: "treina 3x/sem" → "treina 5x/sem")
// - superseded: meta antiga concluída (ex: "objetivo perder 5kg" → "perdi 5kg, agora foco hipertrofia")
//
// Trigger: só roda pra memórias do mesmo kind. Confidence ≥ 0.85 do resolver
// auto-archive a antiga + cria audit log em apex_memory_conflicts.

import Anthropic from '@anthropic-ai/sdk';
import { isAnthropicBillingError, isBreakerOpen, openBreaker } from '@/lib/apex/_shared/billing-guard';
import type { ExtractedMemory, MemoryKind } from './auto-extractor';

const MODEL = 'claude-haiku-4-5-20251001';
const MAX_TOKENS = 600;
const AUTO_ARCHIVE_THRESHOLD = 0.85;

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

export type ResolutionKind = 'contradiction' | 'update' | 'superseded';

export interface ExistingMemorySnapshot {
  id: string;
  kind: MemoryKind;
  content: string;
  created_at: string;
}

export interface ConflictResolution {
  hasConflict: boolean;
  archivedMemoryId?: string;
  resolutionKind?: ResolutionKind;
  reason?: string;
  confidence: number;
}

const SYSTEM_PROMPT = `Você é um analista clínico que detecta CONTRADIÇÕES entre memórias acumuladas sobre um paciente.

Recebe:
1. Nova memória extraída de conversa recente
2. Lista de memórias EXISTENTES (mesmo kind) sobre esse paciente

Sua tarefa: dizer se a nova memória CONTRADIZ ou ATUALIZA alguma existente.

Tipos de conflito:
- contradiction: fato DIRETAMENTE oposto ("vegetariano" vs "voltou a comer carne", "alérgico a X" vs "fez teste e tolera X")
- update: refinamento de info ("treina 3x" → "treina 5x"; "perdeu 3kg" → "perdeu 8kg")
- superseded: meta antiga concluída/abandonada ("objetivo perder 5kg" → "perdi 5kg, agora hipertrofia")

Regras estritas:
- Se a nova é COMPLEMENTAR (não contradiz, só adiciona detalhe diferente), retorne hasConflict=false
- Se a nova confirma a antiga (ex: ambas dizem "alérgico a frutos do mar"), retorne hasConflict=false
- Só retorne hasConflict=true se UMA das antigas é claramente substituída/contradita
- archivedMemoryId: ID da memória antiga a archivar
- confidence: 0-1. Quão certo do conflito? Casos óbvios = 0.95. Ambíguos = 0.6.
- reason: 1 frase clara em PT-BR explicando o porquê (ex: "Paciente fez teste lactose e agora tolera — info antiga obsoleta")

Output: APENAS JSON válido, sem markdown:
{
  "hasConflict": true,
  "archivedMemoryId": "uuid-da-antiga",
  "resolutionKind": "contradiction",
  "reason": "Paciente fez teste e tolera lactose — info antiga obsoleta",
  "confidence": 0.92
}

OU, se sem conflito:
{
  "hasConflict": false,
  "confidence": 0.95
}`;

function extractJson(raw: string): unknown {
  const trimmed = raw.trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  const match = trimmed.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('no JSON object found');
  return JSON.parse(match[0]);
}

export function validateResolution(raw: unknown): ConflictResolution {
  if (!raw || typeof raw !== 'object') throw new Error('not an object');
  const r = raw as Record<string, unknown>;
  const hasConflict = r.hasConflict === true;
  const confidence = Math.max(0, Math.min(1, Number(r.confidence ?? 0.5)));

  if (!hasConflict) {
    return { hasConflict: false, confidence };
  }

  const archivedMemoryId = typeof r.archivedMemoryId === 'string' ? r.archivedMemoryId : '';
  if (!archivedMemoryId) {
    return { hasConflict: false, confidence };
  }

  const resolutionKind = String(r.resolutionKind ?? 'contradiction') as ResolutionKind;
  if (!['contradiction', 'update', 'superseded'].includes(resolutionKind)) {
    return { hasConflict: false, confidence };
  }

  const reason = typeof r.reason === 'string' ? r.reason.slice(0, 500) : 'conflict detected';

  return {
    hasConflict: true,
    archivedMemoryId,
    resolutionKind,
    reason,
    confidence,
  };
}

export type ResolverResult =
  | { ok: true; resolution: ConflictResolution; model: string }
  | { ok: false; error: string };

/**
 * Roda Haiku pra detectar conflito entre nova memory e existing batch.
 * Só considera existing do MESMO kind (heurística — evita custo desnecessário).
 *
 * Retorna ok=true mesmo com hasConflict=false (não-conflito é válido).
 */
export async function detectMemoryConflict(args: {
  newMemory: ExtractedMemory;
  existing: ExistingMemorySnapshot[];
}): Promise<ResolverResult> {
  // Filtro: só compara com mesmo kind (alergia vs alergia, meta vs meta)
  const candidates = args.existing.filter((m) => m.kind === args.newMemory.kind);
  if (candidates.length === 0) {
    return {
      ok: true,
      resolution: { hasConflict: false, confidence: 1.0 },
      model: '',
    };
  }

  if (isBreakerOpen()) return { ok: false, error: 'anthropic_breaker_open' };

  const client = makeClient();
  const model = getModelName();

  const existingFormatted = candidates
    .map((m) => `- [id: ${m.id}] "${m.content}" (criada em ${m.created_at.slice(0, 10)})`)
    .join('\n');

  const userMsg = `Nova memória (extraída agora):
  · kind: ${args.newMemory.kind}
  · content: "${args.newMemory.content}"
  · contexto: ${args.newMemory.source_message.slice(0, 200)}

Memórias existentes do mesmo kind sobre esse paciente:
${existingFormatted}

Analise: a nova memória contradiz/atualiza alguma existente? Retorne JSON.`;

  try {
    const res = await client.messages.create({
      model,
      max_tokens: MAX_TOKENS,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMsg }],
    });
    const textBlock = res.content.find((b) => b.type === 'text');
    if (!textBlock || textBlock.type !== 'text') return { ok: false, error: 'no_text_block' };

    const parsed = extractJson(textBlock.text);
    const resolution = validateResolution(parsed);

    // Defensive: archivedMemoryId precisa estar nos candidates
    if (resolution.hasConflict && resolution.archivedMemoryId) {
      const valid = candidates.some((c) => c.id === resolution.archivedMemoryId);
      if (!valid) {
        return {
          ok: true,
          resolution: { hasConflict: false, confidence: resolution.confidence },
          model,
        };
      }
    }

    return { ok: true, resolution, model };
  } catch (err) {
    if (isAnthropicBillingError(err)) {
      openBreaker();
      return { ok: false, error: 'anthropic_billing' };
    }
    return { ok: false, error: err instanceof Error ? err.message : 'resolver_failed' };
  }
}

export function shouldAutoArchive(confidence: number): boolean {
  return confidence >= AUTO_ARCHIVE_THRESHOLD;
}

export { AUTO_ARCHIVE_THRESHOLD };
