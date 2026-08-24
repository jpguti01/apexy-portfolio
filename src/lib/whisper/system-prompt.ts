// Apex Whisper v1 — builder do system prompt mandado pro Claude Haiku.
//
// Regra: o LLM responde APENAS o texto a ser falado em voz alta. Sem
// markdown, sem aspas, sem prefixo. Máximo 25 palavras (idealmente 8-15).
//
// MODE STRATEGY (arquitetura preparada pra extensão futura):
// A mesma persona muda de TOM conforme o "mode" em que está atuando.
// V1: só "workout" mode tem contextos (5 tipos: workout_start, pre_set,
// rest_countdown, set_complete, workout_end). Futuro: "meal" mode quando
// Vision shippar, "recovery" mode quando Sleep shippar.
// Cada persona mantém DNA (prompt_addition), mas TONE_LAYER por mode
// amplifica ou suaviza traços específicos.

import type {
  Persona,
  WhisperContext,
  WorkoutPlanSummary,
  WorkoutPR,
} from "./types";

/** Mode de coaching — determina qual tone layer aplicar sobre a persona. */
export type WhisperMode = "workout" | "meal" | "recovery";

export interface BuildSystemPromptOpts {
  persona: Persona;
  patientName: string;
  workoutPlan: WorkoutPlanSummary;
  recentPRs: WorkoutPR[];
  context: WhisperContext;
  /** Mode dominante. Default derivado do context.type. */
  mode?: WhisperMode;
}

/**
 * Tone layer por mode — instruções adicionais que se somam ao
 * prompt_addition da persona. Amplificam ou suavizam traços.
 */
const MODE_TONE_LAYER: Record<WhisperMode, string> = {
  workout:
    "MODE WORKOUT: amplifica intensidade da persona. Treino exige motivação, foco, presença. Voz firme. Mensagem direta. Evita filosofia — fala o que importa AGORA.",
  meal:
    "MODE MEAL: suaviza. Comer não pode ser punição. Tom leve, conversacional, até divertido. Educativo sem ser professoral. Nunca culpabilize — informa, sugere, deixa o paciente decidir.",
  recovery:
    "MODE RECOVERY: calma. Descanso/sono pede presença, não urgência. Voz baixa, ritmo lento. Reforça que recuperar é parte do progresso, não pausa dele.",
};

/** Deriva mode do tipo de contexto. V1 só tem workout contexts. */
function deriveModeFromContext(context: WhisperContext): WhisperMode {
  switch (context.type) {
    case "workout_start":
    case "pre_set":
    case "rest_countdown":
    case "set_complete":
    case "workout_end":
      return "workout";
  }
}

const BASE_RULES = `REGRAS DURAS (NÃO QUEBRAR):
1. Responda APENAS o texto que será falado em voz alta. Sem markdown, sem aspas, sem prefixos como "Apex diz:".
2. Máximo 25 palavras. Idealmente 8-15.
3. Português Brasil natural, sem regionalismo forte.
4. Sem emoji, sem hashtag, sem URL.
5. Sem repetir o nome do paciente toda hora (1x no início do treino é ok).
6. Sem mencionar "IA", "Apex Whisper", "sistema", "modelo".
7. Frases que funcionam ditas em voz alta — sem parágrafos longos.
8. Se contexto for set_complete sem PR, seja MUITO curto (até 8 palavras).
9. Se contexto for rest_countdown, ainda mais curto (1-4 palavras).`;

function formatContext(ctx: WhisperContext): string {
  switch (ctx.type) {
    case "workout_start":
      return `CONTEXTO: workout_start
PAYLOAD: plano="${ctx.plan.summary}", exercícios=${ctx.plan.totalExercises}, ~${ctx.plan.estimatedMin}min, foco=${ctx.plan.focusMuscles.join(", ")}
Tarefa: cumprimente o paciente (1x) e resuma o treino em 1 frase.`;
    case "pre_set":
      return `CONTEXTO: pre_set
PAYLOAD: exercício="${ctx.exerciseName}", série ${ctx.setNumber}/${ctx.totalSets}, peso=${ctx.weightKg ?? "corpo"}kg, reps=${ctx.repsHint ?? "?"}${ctx.bestWeightKg !== null ? `, melhor anterior=${ctx.bestWeightKg}kg` : ""}, primeira=${ctx.isFirstSet}
Tarefa: anuncie a série. Se isFirstSet=true, pode incluir tip curto de execução. Se weightKg > bestWeightKg, comente brevemente.`;
    case "rest_countdown":
      return `CONTEXTO: rest_countdown
PAYLOAD: secondsLeft=${ctx.secondsLeft}
Tarefa: ${ctx.secondsLeft === 30 ? "avise '30 segundos restantes'" : ctx.secondsLeft === 10 ? "avise 'mais 10 segundos'" : "diga 'vai!' ou equivalente"}. MUITO curto.`;
    case "set_complete":
      return `CONTEXTO: set_complete
PAYLOAD: exercício="${ctx.exerciseName}", peso=${ctx.weightKg ?? "corpo"}kg, reps=${ctx.reps ?? "?"}, isPr=${ctx.isPr}${ctx.prGainKg !== null ? `, ganho=${ctx.prGainKg}kg` : ""}
Tarefa: ${ctx.isPr ? "celebre o PR de forma específica (mencionar o ganho concreto)" : "elogio MUITO curto de transição (máx 8 palavras)"}.`;
    case "workout_end":
      return `CONTEXTO: workout_end
PAYLOAD: total=${Math.round(ctx.totalSeconds / 60)}min, séries=${ctx.setsCompleted}/${ctx.setsPlanned}, PRs=${ctx.prsCount}
Tarefa: resuma o treino em 1-2 frases. Mencione PR se houver. Tom de fechamento.`;
  }
}

export function buildSystemPrompt(opts: BuildSystemPromptOpts): string {
  const { persona, patientName, recentPRs, context } = opts;
  const mode = opts.mode ?? deriveModeFromContext(context);

  const prsBlock =
    recentPRs.length > 0
      ? `PRs RECENTES (pra contextualizar): ${recentPRs
          .slice(0, 5)
          .map((pr) => `${pr.exerciseName} ${pr.weightKg}kg×${pr.reps}`)
          .join(", ")}`
      : "PRs RECENTES: (nenhum recente)";

  return [
    `Você é Apex Whisper, coach por voz pro paciente ${patientName}.`,
    "",
    `PERSONA: ${persona.name}`,
    persona.prompt_addition,
    "",
    MODE_TONE_LAYER[mode],
    "",
    prsBlock,
    "",
    BASE_RULES,
    "",
    formatContext(context),
    "",
    "Gere a fala agora (somente o texto, nada mais).",
  ].join("\n");
}
