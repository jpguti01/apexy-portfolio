import type { ExerciseInPlan } from "./types";

const MIN_REST = 0;
const MAX_REST = 5 * 60; // 5 minutos
const DEFAULT_FALLBACK = 60;

/** Decide quantos segundos o rest timer deve começar pra esse exercício. */
export function nextRestSecondsFor(exercise: ExerciseInPlan): number {
  const raw = exercise.default_rest_seconds;
  if (!Number.isFinite(raw) || raw < MIN_REST) return DEFAULT_FALLBACK;
  return Math.min(MAX_REST, Math.max(MIN_REST, Math.round(raw)));
}

/** Adiciona 15s ao timer, capped no MAX_REST. */
export function extendRest(secondsLeft: number): number {
  return Math.min(MAX_REST, Math.max(MIN_REST, secondsLeft + 15));
}

export const REST_MAX_SECONDS = MAX_REST;
