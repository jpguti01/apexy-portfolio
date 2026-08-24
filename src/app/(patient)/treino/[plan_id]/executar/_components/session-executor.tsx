"use client";

import { useReducer, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ExerciseInPlan, SessionState } from "@/lib/workout-execution/types";
import { initSessionState, sessionReducer } from "@/lib/workout-execution/session-reducer";
import { saveSession, loadSession, clearSession } from "@/lib/workout-execution/persist";
import type { PersonaSlug } from "@/lib/whisper/types";
import { WhisperEngine } from "@/components/whisper/whisper-engine";
import { ExerciseScreen } from "./exercise-screen";
import { RestTimerOverlay } from "./rest-timer-overlay";
import { TransitionScreen } from "./transition-screen";
import { CompletionScreen } from "./completion-screen";
import { PauseMenu } from "./pause-menu";

interface Props {
  planId: string;
  workoutTitle: string;
  patientName: string;
  patientHandle?: string | null;
  patientAvatarUrl?: string | null;
  patientWeightKg?: number | null;
  exercises: ExerciseInPlan[];
  /** Apex Whisper v1 — sem isso, engine fica idle. */
  whisperEnabled?: boolean;
  whisperPersonaSlug?: PersonaSlug;
}

const SAVE_DEBOUNCE_MS = 300;

export function SessionExecutor({ planId, workoutTitle, patientName, patientHandle, patientAvatarUrl, patientWeightKg, exercises, whisperEnabled, whisperPersonaSlug }: Props) {
  const router = useRouter();
  const [state, dispatch] = useReducer(
    sessionReducer,
    null as unknown as SessionState,
    () => {
      // Lazy init: tenta restaurar do localStorage
      const restored = typeof window !== "undefined" ? loadSession(planId) : null;
      if (restored && restored.exercises.length === exercises.length) {
        return restored;
      }
      return initSessionState({ planId, exercises, startedAt: new Date().toISOString() });
    }
  );

  const [pauseMenuOpen, setPauseMenuOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [completionId, setCompletionId] = useState<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounced auto-save em localStorage
  useEffect(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveSession(planId, state), SAVE_DEBOUNCE_MS);
    return () => { if (saveTimer.current) clearTimeout(saveTimer.current); };
  }, [planId, state]);

  // Rest timer tick via rAF
  useEffect(() => {
    if (!state.restTimer.active) return;
    let raf = 0;
    function loop() {
      dispatch({ type: "TICK_TIMER" });
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [state.restTimer.active]);

  // Transition end watcher
  useEffect(() => {
    if (state.status !== "transitioning" || !state.transitionEndTime) return;
    const remaining = Math.max(0, state.transitionEndTime - Date.now());
    const id = setTimeout(() => dispatch({ type: "FINISH_TRANSITION" }), remaining);
    return () => clearTimeout(id);
  }, [state.status, state.transitionEndTime]);

  // POST when completed
  useEffect(() => {
    if (state.status !== "completed" || submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    const durationMs = Date.now() - new Date(state.startedAt).getTime();
    const durationMin = Math.max(1, Math.round(durationMs / 60000));

    fetch("/api/workout/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        plan_id: state.planId,
        started_at: state.startedAt,
        duration_min: durationMin,
        logs: state.logs,
      }),
    })
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data?.error ?? "Falha ao salvar");
        if (data?.completion_id) setCompletionId(data.completion_id);
        clearSession(planId);
      })
      .catch((e) => {
        setSubmitError(String(e?.message ?? e));
        // Flag pending pra retry quando voltar online
        try { localStorage.setItem(`apex-session-${planId}-pending`, "1"); } catch {}
      })
      .finally(() => setSubmitting(false));
  }, [state.status, state.startedAt, state.planId, state.logs, planId, submitting]);

  const currentExercise = state.exercises[state.currentIndex];
  const exerciseIds = state.exercises.map((e) => e.id);
  const completedIds = new Set(
    state.exercises.filter((e) => (state.logs[e.id]?.length ?? 0) >= e.default_sets).map((e) => e.id)
  );

  if (state.status === "completed") {
    return (
      <CompletionScreen
        state={state}
        patientName={patientName}
        patientHandle={patientHandle}
        patientAvatarUrl={patientAvatarUrl}
        patientWeightKg={patientWeightKg}
        workoutTitle={workoutTitle}
        completionId={completionId}
      />
    );
  }

  if (state.status === "transitioning" && state.currentIndex < state.exercises.length - 1) {
    const previous = state.exercises[state.currentIndex];
    const next = state.exercises[state.currentIndex + 1];
    return (
      <TransitionScreen
        previousName={previous.name}
        setsCompleted={state.logs[previous.id]?.length ?? 0}
        next={next}
        onSkip={() => dispatch({ type: "FINISH_TRANSITION" })}
      />
    );
  }

  return (
    <>
      <ExerciseScreen
        exercise={currentExercise}
        currentIndex={state.currentIndex}
        total={state.exercises.length}
        exerciseIds={exerciseIds}
        completedIds={completedIds}
        logs={state.logs[currentExercise.id] ?? []}
        bottomSheetSnap={state.bottomSheetSnap}
        onLogSet={(exerciseId, log) => {
          dispatch({ type: "LOG_SET", payload: { exerciseId, log } });
          try { navigator.vibrate?.(20); } catch {}
        }}
        onExit={() => setPauseMenuOpen(true)}
        onPause={() => setPauseMenuOpen(true)}
        onJump={(idx) => dispatch({ type: "JUMP_TO_INDEX", payload: idx })}
        onSnapChange={(snap) => dispatch({ type: "SET_BOTTOM_SHEET_SNAP", payload: snap })}
      />

      <RestTimerOverlay
        active={state.restTimer.active}
        secondsLeft={state.restTimer.secondsLeft}
        totalSeconds={state.restTimer.durationDefault}
        onSkip={() => dispatch({ type: "SKIP_REST" })}
        onExtend15={() => dispatch({ type: "EXTEND_REST_15S" })}
        onZero={() => { /* state will reflect zero on next TICK */ }}
      />

      <PauseMenu
        open={pauseMenuOpen}
        onClose={() => setPauseMenuOpen(false)}
        onResume={() => setPauseMenuOpen(false)}
        onExit={() => {
          clearSession(planId);
          router.push(`/meu-plano`);
        }}
        whisperEnabled={whisperEnabled}
      />

      {/* Apex Whisper v1 — coach por voz. Self-gated em `enabled`. */}
      <WhisperEngine
        state={state}
        enabled={whisperEnabled ?? false}
        persona_slug={whisperPersonaSlug ?? "apex"}
        workout_completion_id={completionId}
      />

      {submitError && (
        <div className="fixed bottom-4 left-4 right-4 z-50 bg-danger/20 border border-danger/50 rounded-card p-3 text-xs text-danger" role="alert">
          Não foi possível salvar online: {submitError}. Marcamos pra sincronizar depois.
        </div>
      )}
    </>
  );
}
