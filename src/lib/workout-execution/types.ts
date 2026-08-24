// Shared types for workout execution session.

export interface SetLog {
  setNumber: number;        // 1-indexed
  weightKg: number | null;  // null pra peso corporal
  reps: number | null;
  loggedAt: string;         // ISO string
}

export interface ExerciseInPlan {
  id: string;                          // workout_plan_exercises.id
  name: string;
  library_id: string | null;
  default_sets: number;
  default_reps: string | null;         // "8-12" pode ser range textual
  default_rest_seconds: number;
  notes: string | null;
  // Library-derived (opcional, vem de exercise_library quando library_id existe):
  model_url: string | null;
  animation_clip: string | null;
  animation_status: string | null;
  camera_preset: string | null;
  playback_speed: number | null;
  preview_url: string | null;
  thumbnail_url: string | null;
  image_start_url: string | null;
  image_end_url: string | null;
  media_source: string | null;
  media_review_status: string | null;
  primary_muscles: string[] | null;
  execution_steps: string[] | null;
  common_mistakes: string[] | null;
  breathing_pattern: string | null;
  equipment: string | null;
  muscle_group: string;
}

export interface RestTimerState {
  active: boolean;
  secondsLeft: number;
  durationDefault: number;
  /** ms epoch quando deve zerar; usado pra drift correction */
  targetEndTime: number | null;
}

export type SessionStatus = "executing" | "transitioning" | "paused" | "completed";

export interface SessionState {
  planId: string;
  exercises: ExerciseInPlan[];
  currentIndex: number;
  startedAt: string;                          // ISO
  logs: Record<string, SetLog[]>;             // key: ExerciseInPlan.id
  restTimer: RestTimerState;
  status: SessionStatus;
  bottomSheetSnap: "compact" | "expanded";
  /** ms epoch quando transition deve terminar (status="transitioning") */
  transitionEndTime: number | null;
}

export type SessionAction =
  | { type: "LOG_SET"; payload: { exerciseId: string; log: SetLog } }
  | { type: "TICK_TIMER" }
  | { type: "SKIP_REST" }
  | { type: "EXTEND_REST_15S" }
  | { type: "START_TRANSITION"; payload: { durationMs: number } }
  | { type: "FINISH_TRANSITION" }
  | { type: "NEXT_EXERCISE" }
  | { type: "PREV_EXERCISE" }
  | { type: "JUMP_TO_INDEX"; payload: number }
  | { type: "PAUSE" }
  | { type: "RESUME" }
  | { type: "SET_BOTTOM_SHEET_SNAP"; payload: "compact" | "expanded" }
  | { type: "RESTORE_FROM_LOCAL_STORAGE"; payload: SessionState }
  | { type: "COMPLETE_SESSION" };
