"use client";

// Apex Whisper v1 — detector de transições no SessionState que enfileira
// utterances no WhisperQueue.
//
// IMPORTANTE: read-only sobre o reducer de workout-execution. Nada de
// dispatch — o engine apenas observa state slices e emite contextos
// Whisper. Modificar session-reducer.ts é fora de escopo desta camada.
//
// Transições detectadas em v1:
//   • workout_start  — primeira render com startedAt definido (gated por ref).
//   • pre_set        — currentIndex mudou (novo exercício) OU restTimer ativo
//                       passou de true → false (descanso acabou, próxima série).
//   • rest_countdown — restTimer.active e secondsLeft cruzou 30 ou 10 (ou 0).
//   • set_complete   — total de logs aumentou (novo LOG_SET no reducer).
//   • workout_end    — status mudou pra "completed".

import { useEffect, useRef } from "react";
import type { SessionState, ExerciseInPlan } from "@/lib/workout-execution/types";
import type {
  WhisperContext,
  PersonaSlug,
  WorkoutPlanSummary,
  WorkoutPR,
} from "./types";
import type { UseWhisperQueueResult } from "./use-whisper-queue";

export interface UseWhisperEngineOpts {
  /** State do useReducer em session-executor. */
  state: SessionState;
  /** Snapshot de PRs recentes pra contextualizar pre_set / set_complete. */
  recentPRs: WorkoutPR[];
  /** Persona do paciente. */
  persona_slug: PersonaSlug;
  /** Liga/desliga o engine sem desmontar (paciente toggla mid-workout). */
  enabled: boolean;
  /** Queue retornada por useWhisperQueue. */
  queue: UseWhisperQueueResult;
  /** Função opcional pra computar resumo do plano (caro — vem do parent). */
  planSummary?: WorkoutPlanSummary;
}

/** Prioridades por contexto. Pre_set e workout_end alta; rest_countdown média. */
const PRIORITY: Record<WhisperContext["type"], number> = {
  workout_start: 9,
  pre_set: 8,
  set_complete: 7,
  workout_end: 9,
  rest_countdown: 5,
};

export function useWhisperEngine(opts: UseWhisperEngineOpts): void {
  const { state, recentPRs, persona_slug, enabled, queue, planSummary } = opts;
  const prevRef = useRef<{
    startedAt: string | null;
    currentIndex: number;
    totalLogsCount: number;
    restActive: boolean;
    secondsLeft: number;
    status: SessionState["status"] | null;
  }>({
    startedAt: null,
    currentIndex: 0,
    totalLogsCount: 0,
    restActive: false,
    secondsLeft: 0,
    status: null,
  });

  // Quando engine desativa, limpa queue (não deixa fala fantasma).
  useEffect(() => {
    if (!enabled) {
      queue.clear();
    }
  }, [enabled, queue]);

  useEffect(() => {
    if (!enabled) return;

    const prev = prevRef.current;
    const totalLogsCount = countTotalLogs(state.logs);

    // 1. workout_start — startedAt passou de null pra string.
    if (prev.startedAt === null && state.startedAt) {
      const plan: WorkoutPlanSummary =
        planSummary ?? deriveSummary(state.exercises);
      enqueueContext(queue, persona_slug, { type: "workout_start", plan });
    }

    // 2. pre_set — currentIndex mudou OU restTimer caiu pra inativo (descanso acabou).
    const indexChanged = prev.currentIndex !== state.currentIndex;
    const restJustEnded = prev.restActive && !state.restTimer.active;
    if ((indexChanged || restJustEnded) && state.status === "executing") {
      const currentEx = state.exercises[state.currentIndex];
      if (currentEx) {
        const logsForEx = state.logs[currentEx.id] ?? [];
        const setNumber = Math.min(logsForEx.length + 1, currentEx.default_sets);
        const isFirstSet = logsForEx.length === 0;
        const best = bestWeightFromPRs(recentPRs, currentEx.name);
        enqueueContext(queue, persona_slug, {
          type: "pre_set",
          exerciseName: currentEx.name,
          setNumber,
          totalSets: currentEx.default_sets,
          weightKg: best, // server vai refinar — null = peso corporal
          repsHint: currentEx.default_reps,
          bestWeightKg: best,
          isFirstSet,
        });
      }
    }

    // 3. set_complete — total de logs aumentou.
    if (totalLogsCount > prev.totalLogsCount) {
      const lastEx = state.exercises[state.currentIndex];
      const logsForEx = lastEx ? state.logs[lastEx.id] ?? [] : [];
      const lastLog = logsForEx[logsForEx.length - 1];
      if (lastEx && lastLog) {
        const best = bestWeightFromPRs(recentPRs, lastEx.name);
        const isPr =
          best !== null &&
          lastLog.weightKg !== null &&
          lastLog.weightKg > best;
        enqueueContext(queue, persona_slug, {
          type: "set_complete",
          exerciseName: lastEx.name,
          weightKg: lastLog.weightKg,
          reps: lastLog.reps,
          isPr,
          prGainKg:
            isPr && best !== null && lastLog.weightKg !== null
              ? lastLog.weightKg - best
              : null,
        });
      }
    }

    // 4. rest_countdown — secondsLeft cruzou 30, 10, ou 0.
    if (state.restTimer.active) {
      const sec = state.restTimer.secondsLeft;
      const prevSec = prev.secondsLeft;
      for (const threshold of [30, 10, 0] as const) {
        if (prevSec > threshold && sec <= threshold) {
          enqueueContext(queue, persona_slug, {
            type: "rest_countdown",
            secondsLeft: threshold,
          });
          break;
        }
      }
    }

    // 5. workout_end — status virou "completed".
    if (prev.status !== "completed" && state.status === "completed") {
      const stats = computeEndStats(state);
      enqueueContext(queue, persona_slug, {
        type: "workout_end",
        ...stats,
      });
    }

    prevRef.current = {
      startedAt: state.startedAt,
      currentIndex: state.currentIndex,
      totalLogsCount,
      restActive: state.restTimer.active,
      secondsLeft: state.restTimer.secondsLeft,
      status: state.status,
    };
  }, [state, recentPRs, persona_slug, enabled, queue, planSummary]);
}

// ─── Helpers (puros — facilita teste isolado depois se necessário) ─────────

function countTotalLogs(logs: SessionState["logs"]): number {
  let total = 0;
  for (const k in logs) {
    total += logs[k]?.length ?? 0;
  }
  return total;
}

function deriveSummary(exercises: ExerciseInPlan[]): WorkoutPlanSummary {
  const muscles = new Set<string>();
  for (const ex of exercises) muscles.add(ex.muscle_group);
  const focus = Array.from(muscles).slice(0, 3);
  const totalSets = exercises.reduce((sum, ex) => sum + ex.default_sets, 0);
  // Estimativa simples: 45s por série + 60s descanso médio.
  const estimatedMin = Math.round((totalSets * (45 + 60)) / 60);
  return {
    summary: focus.join(" + "),
    totalExercises: exercises.length,
    estimatedMin,
    focusMuscles: focus,
  };
}

function bestWeightFromPRs(prs: WorkoutPR[], exerciseName: string): number | null {
  const matches = prs.filter(
    (pr) => pr.exerciseName.toLowerCase() === exerciseName.toLowerCase()
  );
  if (matches.length === 0) return null;
  return Math.max(...matches.map((pr) => pr.weightKg));
}

function computeEndStats(state: SessionState): {
  totalSeconds: number;
  setsCompleted: number;
  setsPlanned: number;
  prsCount: number;
} {
  const startMs = state.startedAt ? new Date(state.startedAt).getTime() : Date.now();
  const totalSeconds = Math.max(0, Math.round((Date.now() - startMs) / 1000));
  const setsCompleted = countTotalLogs(state.logs);
  const setsPlanned = state.exercises.reduce((sum, ex) => sum + ex.default_sets, 0);
  // PR count = série atual com peso > qualquer série anterior do mesmo exercício.
  let prsCount = 0;
  for (const ex of state.exercises) {
    const logs = state.logs[ex.id] ?? [];
    let bestPrev = -Infinity;
    for (const log of logs) {
      const w = log.weightKg ?? -Infinity;
      if (w > bestPrev && bestPrev !== -Infinity) prsCount++;
      if (w > bestPrev) bestPrev = w;
    }
  }
  return { totalSeconds, setsCompleted, setsPlanned, prsCount };
}

function enqueueContext(
  queue: UseWhisperQueueResult,
  persona_slug: PersonaSlug,
  context: WhisperContext
): void {
  queue.enqueue({
    context,
    persona_slug,
    priority: PRIORITY[context.type],
  });
}
