// Apex Whisper v1 — types compartilhados entre cliente, server e testes.
//
// Spec: docs/superpowers/specs/2026-05-29-apex-whisper-v1-design.md

export const PERSONA_SLUGS = ["apex", "carolina", "rafael", "julia", "caio"] as const;
export type PersonaSlug = (typeof PERSONA_SLUGS)[number];

export interface Persona {
  slug: PersonaSlug;
  name: string;
  /** ID da voz no ElevenLabs (validar via voice library antes de shippar). */
  voice_id_elevenlabs: string;
  /** Tom + instruções específicas adicionadas ao system prompt. */
  prompt_addition: string;
  /** Texto curto usado pra preview no PersonaPicker (sample player). */
  sample_text: string;
}

export type WhisperContextType =
  | "workout_start"
  | "pre_set"
  | "rest_countdown"
  | "set_complete"
  | "workout_end";

export interface WorkoutPlanSummary {
  /** Resumo curto pro LLM (ex: "Peito + tríceps, 6 exercícios, ~42min"). */
  summary: string;
  totalExercises: number;
  estimatedMin: number;
  focusMuscles: string[];
}

export interface WorkoutPR {
  exerciseName: string;
  weightKg: number;
  reps: number;
  /** ISO string. */
  dateIso: string;
}

export interface WhisperContext_WorkoutStart {
  type: "workout_start";
  plan: WorkoutPlanSummary;
}

export interface WhisperContext_PreSet {
  type: "pre_set";
  exerciseName: string;
  setNumber: number;
  totalSets: number;
  /** Carga sugerida em kg. null pra peso corporal. */
  weightKg: number | null;
  /** Range textual (ex: "8-12") OU número como string. */
  repsHint: string | null;
  /** Carga melhor do paciente neste exercício; usado pra contextualizar. */
  bestWeightKg: number | null;
  isFirstSet: boolean;
}

export interface WhisperContext_RestCountdown {
  type: "rest_countdown";
  /** Pontos-chave que disparam fala: 30, 10, 0. */
  secondsLeft: 30 | 10 | 0;
}

export interface WhisperContext_SetComplete {
  type: "set_complete";
  exerciseName: string;
  weightKg: number | null;
  reps: number | null;
  isPr: boolean;
  /** Se isPr, ganho em kg vs melhor anterior. */
  prGainKg: number | null;
}

export interface WhisperContext_WorkoutEnd {
  type: "workout_end";
  totalSeconds: number;
  setsCompleted: number;
  setsPlanned: number;
  prsCount: number;
}

export type WhisperContext =
  | WhisperContext_WorkoutStart
  | WhisperContext_PreSet
  | WhisperContext_RestCountdown
  | WhisperContext_SetComplete
  | WhisperContext_WorkoutEnd;

export type WhisperUtteranceStatus =
  | "queued"
  | "generating"
  | "playing"
  | "played"
  | "skipped"
  | "error";

export interface WhisperUtterance {
  /** ID local UUID-like; reconciliação com server log via log_id. */
  id: string;
  context: WhisperContext;
  persona_slug: PersonaSlug;
  /** Prioridade: 0 (baixa) a 10 (alta). pre_set e workout_end são 8+. */
  priority: number;
  status: WhisperUtteranceStatus;
  /** Texto gerado pelo LLM (preenche quando status >= "playing"). */
  text?: string;
  /** Data URL ou blob URL do MP3; só preenche durante playback. */
  audio_url?: string;
  /** ID da row em whisper_utterances_log (server). */
  log_id?: string;
  /** Latency total servidor (LLM + TTS) em ms. */
  generated_ms?: number;
  /** ms epoch quando entrou na queue. */
  enqueued_at: number;
  /** Error message se status === "error". */
  error?: string;
}

/** Payload passado pro `enqueue` (campos opcionais que a queue preenche). */
export type WhisperEnqueueInput = Pick<
  WhisperUtterance,
  "context" | "persona_slug" | "priority"
>;
