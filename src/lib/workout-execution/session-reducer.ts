import type { SessionAction, SessionState, ExerciseInPlan } from "./types";
import { extendRest, nextRestSecondsFor } from "./rest-duration";

interface InitArgs {
  planId: string;
  exercises: ExerciseInPlan[];
  startedAt: string;
}

export function initSessionState({ planId, exercises, startedAt }: InitArgs): SessionState {
  return {
    planId,
    exercises,
    currentIndex: 0,
    startedAt,
    logs: {},
    restTimer: { active: false, secondsLeft: 0, durationDefault: 0, targetEndTime: null },
    status: "executing",
    bottomSheetSnap: "compact",
    transitionEndTime: null,
  };
}

const TRANSITION_MS = 5000;

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case "LOG_SET": {
      const { exerciseId, log } = action.payload;
      const exercise = state.exercises.find((e) => e.id === exerciseId);
      if (!exercise) return state;
      const existing = state.logs[exerciseId] ?? [];
      const nextLogs = { ...state.logs, [exerciseId]: [...existing, log] };
      const isLastSetOfExercise = nextLogs[exerciseId].length >= exercise.default_sets;
      const isLastExercise = state.currentIndex >= state.exercises.length - 1;

      if (isLastSetOfExercise && isLastExercise) {
        return {
          ...state,
          logs: nextLogs,
          status: "completed",
          restTimer: { active: false, secondsLeft: 0, durationDefault: 0, targetEndTime: null },
        };
      }
      if (isLastSetOfExercise) {
        return {
          ...state,
          logs: nextLogs,
          status: "transitioning",
          transitionEndTime: Date.now() + TRANSITION_MS,
          restTimer: { active: false, secondsLeft: 0, durationDefault: 0, targetEndTime: null },
        };
      }
      const restSeconds = nextRestSecondsFor(exercise);
      return {
        ...state,
        logs: nextLogs,
        restTimer: {
          active: restSeconds > 0,
          secondsLeft: restSeconds,
          durationDefault: restSeconds,
          targetEndTime: restSeconds > 0 ? Date.now() + restSeconds * 1000 : null,
        },
      };
    }

    case "TICK_TIMER": {
      if (!state.restTimer.active || !state.restTimer.targetEndTime) return state;
      const secondsLeft = Math.max(
        0,
        Math.ceil((state.restTimer.targetEndTime - Date.now()) / 1000)
      );
      if (secondsLeft === 0) {
        return {
          ...state,
          restTimer: { active: false, secondsLeft: 0, durationDefault: state.restTimer.durationDefault, targetEndTime: null },
        };
      }
      return { ...state, restTimer: { ...state.restTimer, secondsLeft } };
    }

    case "SKIP_REST": {
      return {
        ...state,
        status: "executing",
        restTimer: { active: false, secondsLeft: 0, durationDefault: state.restTimer.durationDefault, targetEndTime: null },
      };
    }

    case "EXTEND_REST_15S": {
      if (!state.restTimer.active) return state;
      const nextSeconds = extendRest(state.restTimer.secondsLeft);
      return {
        ...state,
        restTimer: {
          ...state.restTimer,
          secondsLeft: nextSeconds,
          targetEndTime: Date.now() + nextSeconds * 1000,
        },
      };
    }

    case "START_TRANSITION": {
      return { ...state, status: "transitioning", transitionEndTime: Date.now() + action.payload.durationMs };
    }

    case "FINISH_TRANSITION": {
      if (state.currentIndex >= state.exercises.length - 1) {
        return { ...state, status: "completed", transitionEndTime: null };
      }
      return { ...state, currentIndex: state.currentIndex + 1, status: "executing", transitionEndTime: null };
    }

    case "NEXT_EXERCISE": {
      const next = Math.min(state.exercises.length - 1, state.currentIndex + 1);
      return {
        ...state,
        currentIndex: next,
        status: "executing",
        restTimer: { active: false, secondsLeft: 0, durationDefault: 0, targetEndTime: null },
      };
    }

    case "PREV_EXERCISE": {
      const prev = Math.max(0, state.currentIndex - 1);
      return {
        ...state,
        currentIndex: prev,
        status: "executing",
        restTimer: { active: false, secondsLeft: 0, durationDefault: 0, targetEndTime: null },
      };
    }

    case "JUMP_TO_INDEX": {
      const idx = Math.max(0, Math.min(state.exercises.length - 1, action.payload));
      return {
        ...state,
        currentIndex: idx,
        status: "executing",
        restTimer: { active: false, secondsLeft: 0, durationDefault: 0, targetEndTime: null },
      };
    }

    case "PAUSE":
      return { ...state, status: "paused" };

    case "RESUME":
      return { ...state, status: "executing" };

    case "SET_BOTTOM_SHEET_SNAP":
      return { ...state, bottomSheetSnap: action.payload };

    case "RESTORE_FROM_LOCAL_STORAGE":
      return action.payload;

    case "COMPLETE_SESSION":
      return {
        ...state,
        status: "completed",
        restTimer: { active: false, secondsLeft: 0, durationDefault: 0, targetEndTime: null },
        transitionEndTime: null,
      };

    default:
      return state;
  }
}
