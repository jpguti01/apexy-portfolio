// Apex IA Onda 3 — Auto-extractor de memórias
//
// Ao fim de conversa Apex<>paciente, Haiku 4.5 analisa o transcript e sugere
// fatos relevantes pra guardar em apex_patient_memory. Não bloqueia resposta.
//
// Custo: ~$0.001-0.003 por conversa (Haiku é 5x mais barato que Sonnet).
// Alto-confidence (>= 0.85): auto-aprovado, visível pro Apex imediatamente.
// Baixo-confidence (< 0.85): review_status='pending', doctor decide.

import Anthropic from '@anthropic-ai/sdk';
import { isAnthropicBillingError, isBreakerOpen, openBreaker } from '@/lib/apex/_shared/billing-guard';

const MODEL = 'claude-haiku-4-5-20251001';
const MAX_TOKENS = 1500;
const AUTO_APPROVE_THRESHOLD = 0.85;

export type MemoryKind =
  | 'preferencia'
  | 'contraindicacao'
  | 'recomendacao_passada'
  | 'observacao_clinica'
  | 'meta_paciente';

export interface ExtractedMemory {
  kind: MemoryKind;
  content: string;
  tags: string[];
  importance: 1 | 2 | 3 | 4 | 5;
  confidence: number; // 0-1
  source_message: string; // snippet original que motivou
}

export type ExtractionResult =
  | { ok: true; memories: ExtractedMemory[]; raw: string; model: string }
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

const SYSTEM_PROMPT = `Você é um observador clínico passivo. Sua tarefa: analisar uma conversa entre um paciente e o agente Apex (saúde/nutrição/treino) e extrair APENAS fatos que valem ser lembrados em futuras conversas.

Regras estritas:
- Idioma: português brasileiro
- Extraia APENAS fatos NÃO óbvios e relevantes pra cuidado futuro. Não extraia trivialidades ("paciente perguntou sobre macros").
- Cada fato vai pra UMA das 5 categorias:
  · preferencia → "prefere treino curto pela manhã", "gosta de receitas frias"
  · contraindicacao → "alérgico a frutos do mar", "lesão lombar 2024", "intolerância a lactose"
  · recomendacao_passada → "iniciou protocolo low-FODMAP em mar/2026", "tentou jejum intermitente — não funcionou"
  · observacao_clinica → "padrão de procrastinação em mudanças graduais", "ansiedade em mudanças bruscas no plano"
  · meta_paciente → "objetivo correr Pan 21k até dez/2026", "casamento em jun/2026 — quer entrar no vestido X"
- content: 1 frase entre 8-200 chars, específica e auditável
- tags: 2-5 tags pra busca futura (ex: ["alergia", "frutos do mar", "alimentar"])
- importance: 1 (curiosidade) a 5 (afeta todo o atendimento futuro). Alérgico=5, preferência refeição=2.
- confidence: 0-1. Quanto certo é? "Paciente disse explicitamente"=0.95. "Dá pra inferir"=0.6.
- source_message: snippet curto (até 200 chars) do que paciente DISSE que motivou o fato.

NÃO extraia:
- Estatísticas/perguntas ("como estão meus macros?")
- Mensagens do próprio Apex (só do paciente)
- Fatos já conhecidos previamente
- Inferências sem base no texto

Se NÃO houver fatos novos relevantes, retorne {"memories": []}. É OK retornar array vazio.

Output: APENAS JSON válido, sem markdown:
{
  "memories": [
    {
      "kind": "contraindicacao",
      "content": "Alérgico a frutos do mar — episódio hemólise pós-camarão em 2024",
      "tags": ["alergia", "frutos do mar", "histórico clínico"],
      "importance": 5,
      "confidence": 0.95,
      "source_message": "Já tive choque anafilático com camarão em 2024, evito tudo do mar"
    }
  ]
}`;

const VALID_KINDS = new Set<MemoryKind>([
  'preferencia',
  'contraindicacao',
  'recomendacao_passada',
  'observacao_clinica',
  'meta_paciente',
]);

function extractJson(raw: string): unknown {
  const trimmed = raw.trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  const match = trimmed.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('no JSON object found');
  return JSON.parse(match[0]);
}

export function validateMemories(raw: unknown): ExtractedMemory[] {
  if (!raw || typeof raw !== 'object') throw new Error('not an object');
  const obj = raw as { memories?: unknown };
  if (!Array.isArray(obj.memories)) throw new Error('memories not array');
  const out: ExtractedMemory[] = [];
  for (const m of obj.memories) {
    if (!m || typeof m !== 'object') continue;
    const mr = m as Record<string, unknown>;
    const kind = String(mr.kind ?? '') as MemoryKind;
    if (!VALID_KINDS.has(kind)) continue;
    const content = typeof mr.content === 'string' ? mr.content.trim() : '';
    if (content.length < 8 || content.length > 1000) continue;
    const tags = Array.isArray(mr.tags) ? mr.tags.map(String).slice(0, 8) : [];
    const importanceRaw = Number(mr.importance);
    const importance = Math.max(1, Math.min(5, Math.round(importanceRaw))) as 1 | 2 | 3 | 4 | 5;
    const confidence = Math.max(0, Math.min(1, Number(mr.confidence ?? 0.7)));
    const source_message = typeof mr.source_message === 'string'
      ? mr.source_message.slice(0, 500)
      : '';
    out.push({ kind, content, tags, importance, confidence, source_message });
  }
  // Hard cap: 5 memories per call pra evitar spam
  return out.slice(0, 5);
}

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
}

/**
 * Extrai memórias candidatas de uma conversa.
 * Retorna ok=true mesmo se memories=[] (não-ação válida).
 * Auto-detecta breaker open + billing error.
 */
export async function extractMemoriesFromConversation(
  messages: ConversationMessage[],
): Promise<ExtractionResult> {
  if (messages.length < 2) return { ok: true, memories: [], raw: '', model: '' };
  if (isBreakerOpen()) return { ok: false, error: 'anthropic_breaker_open' };

  const client = makeClient();
  const model = getModelName();

  // Formata conversa pra prompt — só últimas 12 messages pra cap tokens
  const recent = messages.slice(-12);
  const conversation = recent
    .map((m) => `${m.role === 'user' ? 'Paciente' : 'Apex'}: ${m.content.slice(0, 800)}`)
    .join('\n\n');

  const userMsg = `Conversa:\n"""\n${conversation}\n"""\n\nExtraia fatos relevantes pra memória de longo prazo (ou retorne array vazio se nada novo).`;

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
    const raw = textBlock.text;
    const parsed = extractJson(raw);
    const memories = validateMemories(parsed);
    return { ok: true, memories, raw, model };
  } catch (err) {
    if (isAnthropicBillingError(err)) {
      openBreaker();
      return { ok: false, error: 'anthropic_billing' };
    }
    return { ok: false, error: err instanceof Error ? err.message : 'extraction_failed' };
  }
}

export function shouldAutoApprove(confidence: number): boolean {
  return confidence >= AUTO_APPROVE_THRESHOLD;
}

export { AUTO_APPROVE_THRESHOLD, MODEL as DEFAULT_EXTRACTION_MODEL };
