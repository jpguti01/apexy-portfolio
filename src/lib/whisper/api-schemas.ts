// Apex Whisper v1 — Zod schemas pra validar bodies dos endpoints.
//
// Mirror estrutural de src/lib/whisper/types.ts. Mantém schemas próximos
// dos types pra evitar drift — quando adicionar context novo, atualizar
// ambos os arquivos.

import { z } from "zod";
import { PERSONA_SLUGS } from "./types";

export const PersonaSlugSchema = z.enum(PERSONA_SLUGS);

export const WorkoutPlanSummarySchema = z.object({
  summary: z.string().min(1).max(200),
  totalExercises: z.number().int().min(1).max(50),
  estimatedMin: z.number().int().min(1).max(300),
  focusMuscles: z.array(z.string().min(1).max(40)).max(10),
});

export const WorkoutPRSchema = z.object({
  exerciseName: z.string().min(1).max(80),
  weightKg: z.number().min(0).max(1000),
  reps: z.number().int().min(0).max(100),
  dateIso: z.string(),
});

export const WhisperContextSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("workout_start"),
    plan: WorkoutPlanSummarySchema,
  }),
  z.object({
    type: z.literal("pre_set"),
    exerciseName: z.string().min(1).max(80),
    setNumber: z.number().int().min(1).max(20),
    totalSets: z.number().int().min(1).max(20),
    weightKg: z.number().min(0).max(1000).nullable(),
    repsHint: z.string().max(20).nullable(),
    bestWeightKg: z.number().min(0).max(1000).nullable(),
    isFirstSet: z.boolean(),
  }),
  z.object({
    type: z.literal("rest_countdown"),
    secondsLeft: z.union([z.literal(30), z.literal(10), z.literal(0)]),
  }),
  z.object({
    type: z.literal("set_complete"),
    exerciseName: z.string().min(1).max(80),
    weightKg: z.number().min(0).max(1000).nullable(),
    reps: z.number().int().min(0).max(100).nullable(),
    isPr: z.boolean(),
    prGainKg: z.number().min(0).max(500).nullable(),
  }),
  z.object({
    type: z.literal("workout_end"),
    totalSeconds: z.number().int().min(0).max(36000),
    setsCompleted: z.number().int().min(0).max(200),
    setsPlanned: z.number().int().min(0).max(200),
    prsCount: z.number().int().min(0).max(50),
  }),
]);

export const WhisperUtteranceRequestSchema = z.object({
  context: WhisperContextSchema,
  /** Override do profile.whisper_persona_slug. Útil pra demo/admin. */
  persona_slug: PersonaSlugSchema.optional(),
  /** Liga utterance a um workout_completion (FK opcional na tabela). */
  workout_completion_id: z.string().uuid().nullable().optional(),
  /** PRs recentes do paciente pra contextualizar fala. Max 10 entries. */
  recent_prs: z.array(WorkoutPRSchema).max(10).optional(),
});

export type WhisperUtteranceRequest = z.infer<typeof WhisperUtteranceRequestSchema>;

export const WhisperLogRequestSchema = z.object({
  log_id: z.string().uuid(),
  event: z.enum(["played", "skipped", "error"]),
  error_message: z.string().max(1000).optional(),
});

export type WhisperLogRequest = z.infer<typeof WhisperLogRequestSchema>;
