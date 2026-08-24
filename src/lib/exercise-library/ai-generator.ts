// Exercise Library AI Generator — Claude gera metadata estruturada completa
// pra um exercício. Cobre 18 campos do schema + aliases multi-idioma.
//
// Modo de uso:
//   const result = await generateExerciseMetadata({ name: "Supino reto com barra" });
//   if (result.ok) { ...persist with ai_review_status='ai_pending' }

import Anthropic from '@anthropic-ai/sdk';
import { isAnthropicBillingError, isBreakerOpen, openBreaker } from '@/lib/apex/_shared/billing-guard';

const MODEL = 'claude-sonnet-4-6';
const MAX_TOKENS = 2000;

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

export type MuscleGroup =
  | 'peito' | 'costas' | 'ombro' | 'biceps' | 'triceps'
  | 'antebraco' | 'trapezio' | 'abdomen' | 'gluteo'
  | 'quadriceps' | 'isquios' | 'panturrilha' | 'cardio'
  | 'corpo_inteiro' | 'estabilidade' | 'mobilidade';

export type MovementPattern =
  | 'push_horizontal' | 'push_vertical' | 'pull_horizontal' | 'pull_vertical'
  | 'squat' | 'hinge' | 'lunge' | 'carry' | 'rotation' | 'gait' | 'isometric';

export type Mechanic = 'compound' | 'isolation';
export type ForceType = 'push' | 'pull' | 'static' | 'dynamic';
export type Difficulty = 'iniciante' | 'intermediario' | 'avancado';
export type PlaneOfMotion = 'sagittal' | 'frontal' | 'transverse';

export interface ExerciseMetadata {
  // Identificação
  slug: string;
  muscle_group: MuscleGroup;
  primary_muscles: string[];
  secondary_muscles: string[];

  // Biomecânica
  movement_pattern: MovementPattern;
  mechanic: Mechanic;
  force_type: ForceType;
  plane_of_motion: PlaneOfMotion;
  unilateral: boolean;

  // Coaching
  difficulty: Difficulty;
  execution_steps: string[];
  common_mistakes: string[];
  breathing_pattern: string;
  tempo_default: string;
  rpe_range: string;
  contraindications: string[];

  // Equipamento
  equipment: string;
  default_sets: number;
  default_reps: string;
  default_rest_seconds: number;
  notes: string | null;

  // Busca multi-idioma
  search_aliases: string[];
  tags: string[];

  // Tier sugerido
  suggested_tier: 'free' | 'pro' | 'master';
}

const SYSTEM_PROMPT = `Você é um educador físico sênior com 15 anos de prática + PhD em biomecânica. Sua tarefa: gerar metadata estruturada completa pra um exercício, em português brasileiro técnico-acessível.

Regras estritas:
- TODA resposta em JSON válido, sem markdown
- slug: kebab-case ASCII (ex: "supino-reto-barra")
- muscle_group: UM dos enums {peito, costas, ombro, biceps, triceps, antebraco, trapezio, abdomen, gluteo, quadriceps, isquios, panturrilha, cardio, corpo_inteiro, estabilidade, mobilidade}
- primary_muscles: array PT (ex: ["peitoral maior", "deltoide anterior"])
- secondary_muscles: array PT
- movement_pattern: UM dos enums {push_horizontal, push_vertical, pull_horizontal, pull_vertical, squat, hinge, lunge, carry, rotation, gait, isometric}
- mechanic: compound (multi-articular) ou isolation (mono-articular)
- force_type: push, pull, static, dynamic
- plane_of_motion: sagittal, frontal, transverse
- unilateral: true se um lado de cada vez
- difficulty: iniciante, intermediario, avancado
- execution_steps: 4-6 passos curtos imperativos em PT-BR (ex: ["Deite no banco", "Pegue a barra na largura dos ombros", ...])
- common_mistakes: 2-4 erros comuns (ex: ["Cotovelos abertos demais", "Arco lombar excessivo"])
- breathing_pattern: 1 frase (ex: "Inspira na descida, expira na subida")
- tempo_default: notação 4 dígitos (ex: "2010" = 2s desc / 0s pausa / 1s sub / 0s pausa)
- rpe_range: faixa RPE (ex: "7-9")
- contraindications: array de condições (ex: ["lesão lombar aguda", "ombro impingement"])
- equipment: enum {peso_corporal, barra, halter, kettlebell, anilha, polia, maquina, elastico, banco, smith, landmine, trx, medicine_ball, foam_roller}
- default_sets: 2-5
- default_reps: string flexível (ex: "8-12", "AMRAP", "30s")
- default_rest_seconds: 30, 60, 90, 120 ou 180
- notes: string ou null — só preenche se tiver insight especial
- search_aliases: 3-8 sinônimos PT + EN + slang (ex: ["bench press", "supino com barra", "peito barra", "supino reto"])
- tags: 3-6 tags pra filtro (ex: ["forca", "hipertrofia", "compound", "biceps_acessorio"])
- suggested_tier: free (básico universal), pro (intermediário/variação), master (avançado/equipamento exótico)

Output: APENAS JSON válido neste schema:
{
  "slug": "...", "muscle_group": "...", "primary_muscles": [...], "secondary_muscles": [...],
  "movement_pattern": "...", "mechanic": "...", "force_type": "...", "plane_of_motion": "...",
  "unilateral": false, "difficulty": "...", "execution_steps": [...], "common_mistakes": [...],
  "breathing_pattern": "...", "tempo_default": "...", "rpe_range": "...", "contraindications": [...],
  "equipment": "...", "default_sets": 3, "default_reps": "...", "default_rest_seconds": 60, "notes": null,
  "search_aliases": [...], "tags": [...], "suggested_tier": "free"
}`;

export type GenResult =
  | { ok: true; metadata: ExerciseMetadata; raw: string; confidence: number }
  | { ok: false; error: string };

function slugify(s: string): string {
  return s
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 80);
}

function extractJson(raw: string): unknown {
  const trimmed = raw.trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  const match = trimmed.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('no JSON object found');
  return JSON.parse(match[0]);
}

const VALID_MUSCLE_GROUPS = new Set([
  'peito','costas','ombro','biceps','triceps','antebraco','trapezio','abdomen',
  'gluteo','quadriceps','isquios','panturrilha','cardio','corpo_inteiro','estabilidade','mobilidade',
]);
const VALID_MOVEMENT = new Set([
  'push_horizontal','push_vertical','pull_horizontal','pull_vertical',
  'squat','hinge','lunge','carry','rotation','gait','isometric',
]);
const VALID_MECHANIC = new Set(['compound','isolation']);
const VALID_FORCE = new Set(['push','pull','static','dynamic']);
const VALID_PLANE = new Set(['sagittal','frontal','transverse']);
const VALID_DIFFICULTY = new Set(['iniciante','intermediario','avancado']);
const VALID_TIER = new Set(['free','pro','master']);

export function validateMetadata(raw: unknown, fallbackName: string): ExerciseMetadata {
  if (!raw || typeof raw !== 'object') throw new Error('not an object');
  const r = raw as Record<string, unknown>;

  const slug = typeof r.slug === 'string' && r.slug ? slugify(r.slug) : slugify(fallbackName);
  if (!slug) throw new Error('empty slug');

  const muscle_group = String(r.muscle_group ?? '').toLowerCase();
  if (!VALID_MUSCLE_GROUPS.has(muscle_group)) throw new Error(`invalid muscle_group: ${muscle_group}`);

  const movement_pattern = String(r.movement_pattern ?? '');
  if (!VALID_MOVEMENT.has(movement_pattern)) throw new Error(`invalid movement_pattern: ${movement_pattern}`);

  const mechanic = String(r.mechanic ?? '');
  if (!VALID_MECHANIC.has(mechanic)) throw new Error(`invalid mechanic: ${mechanic}`);

  const force_type = String(r.force_type ?? '');
  if (!VALID_FORCE.has(force_type)) throw new Error(`invalid force_type: ${force_type}`);

  const plane_of_motion = String(r.plane_of_motion ?? '');
  if (!VALID_PLANE.has(plane_of_motion)) throw new Error(`invalid plane_of_motion: ${plane_of_motion}`);

  const difficulty = String(r.difficulty ?? '');
  if (!VALID_DIFFICULTY.has(difficulty)) throw new Error(`invalid difficulty: ${difficulty}`);

  const suggested_tier = String(r.suggested_tier ?? 'free');
  if (!VALID_TIER.has(suggested_tier)) throw new Error(`invalid suggested_tier: ${suggested_tier}`);

  const execution_steps = Array.isArray(r.execution_steps) ? r.execution_steps.map(String).slice(0, 8) : [];
  if (execution_steps.length < 3) throw new Error('execution_steps < 3');

  const common_mistakes = Array.isArray(r.common_mistakes) ? r.common_mistakes.map(String).slice(0, 6) : [];
  const primary_muscles = Array.isArray(r.primary_muscles) ? r.primary_muscles.map(String).slice(0, 6) : [];
  if (primary_muscles.length === 0) throw new Error('primary_muscles empty');
  const secondary_muscles = Array.isArray(r.secondary_muscles) ? r.secondary_muscles.map(String).slice(0, 8) : [];
  const contraindications = Array.isArray(r.contraindications) ? r.contraindications.map(String).slice(0, 5) : [];
  const search_aliases = Array.isArray(r.search_aliases) ? r.search_aliases.map(String).slice(0, 12) : [];
  const tags = Array.isArray(r.tags) ? r.tags.map(String).slice(0, 8) : [];

  const default_sets = Math.max(1, Math.min(8, Number(r.default_sets ?? 3)));
  const default_rest_seconds = Math.max(15, Math.min(360, Number(r.default_rest_seconds ?? 60)));

  return {
    slug,
    muscle_group: muscle_group as MuscleGroup,
    primary_muscles,
    secondary_muscles,
    movement_pattern: movement_pattern as MovementPattern,
    mechanic: mechanic as Mechanic,
    force_type: force_type as ForceType,
    plane_of_motion: plane_of_motion as PlaneOfMotion,
    unilateral: r.unilateral === true,
    difficulty: difficulty as Difficulty,
    execution_steps,
    common_mistakes,
    breathing_pattern: String(r.breathing_pattern ?? '').slice(0, 200),
    tempo_default: String(r.tempo_default ?? '2010').slice(0, 10),
    rpe_range: String(r.rpe_range ?? '7-9').slice(0, 20),
    contraindications,
    equipment: String(r.equipment ?? 'peso_corporal').slice(0, 40),
    default_sets,
    default_reps: String(r.default_reps ?? '8-12').slice(0, 30),
    default_rest_seconds,
    notes: r.notes && typeof r.notes === 'string' ? r.notes.slice(0, 500) : null,
    search_aliases,
    tags,
    suggested_tier: suggested_tier as 'free' | 'pro' | 'master',
  };
}

export async function generateExerciseMetadata(args: {
  name: string;
  hint?: string;
}): Promise<GenResult> {
  if (!args.name || args.name.length < 2) return { ok: false, error: 'name_too_short' };
  if (isBreakerOpen()) return { ok: false, error: 'anthropic_breaker_open' };

  const client = makeClient();
  const model = getModelName();
  const userMsg = `Exercício: "${args.name}"${args.hint ? `\nContexto adicional: ${args.hint}` : ''}\n\nGere o JSON completo seguindo as regras.`;

  try {
    const res = await client.messages.create({
      model,
      max_tokens: MAX_TOKENS,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMsg }],
    });
    const textBlock = res.content.find((b) => b.type === 'text');
    if (!textBlock || textBlock.type !== 'text') return { ok: false, error: 'no_text_block' };

    const raw = textBlock.text;
    const parsed = extractJson(raw);
    const metadata = validateMetadata(parsed, args.name);

    // Confidence heurístico: penaliza se faltarem campos opcionais
    const confidence = computeConfidence(metadata);

    return { ok: true, metadata, raw, confidence };
  } catch (err) {
    if (isAnthropicBillingError(err)) {
      openBreaker();
      return { ok: false, error: 'anthropic_billing' };
    }
    return { ok: false, error: err instanceof Error ? err.message : 'gen_failed' };
  }
}

function computeConfidence(m: ExerciseMetadata): number {
  let score = 1.0;
  if (m.common_mistakes.length < 2) score -= 0.05;
  if (m.secondary_muscles.length === 0) score -= 0.05;
  if (m.search_aliases.length < 3) score -= 0.05;
  if (m.contraindications.length === 0) score -= 0.05;
  if (!m.notes) score -= 0.02;
  return Math.max(0.5, Math.min(1.0, score));
}
