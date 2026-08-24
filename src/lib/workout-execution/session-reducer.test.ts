import { describe, it, expect } from "vitest";
import { sessionReducer, initSessionState } from "./session-reducer";
import type { ExerciseInPlan, SessionState, SetLog } from "./types";

function makeExercise(overrides: Partial<ExerciseInPlan> = {}): ExerciseInPlan {
  return {
    id: "ex-1",
    name: "Test Exercise",
    library_id: null,
    default_sets: 3,
    default_reps: "10",
    default_rest_seconds: 60,
    notes: null,
    model_url: null,
    animation_clip: null,
    animation_status: null,
    camera_preset: null,
    playback_speed: null,
    preview_url: null,
    thumbnail_url: null,
    image_start_url: null,
    image_end_url: null,
    media_source: null,
    media_review_status: null,
    primary_muscles: null,
    execution_steps: null,
    common_mistakes: null,
    breathing_pattern: null,
    equipment: null,
    muscle_group: "peito",
    ...overrides,
  };
}

function makeLog(setNumber: number, weight = 60, reps = 10): SetLog {
  return { setNumber, weightKg: weight, reps, loggedAt: new Date().toISOString() };
}

function makeState(overrides: Partial<SessionState> = {}): SessionState {
  return {
    planId: "p-1",
    exercises: [makeExercise({ id: "ex-1" }), makeExercise({ id: "ex-2", default_sets: 2 })],
    currentIndex: 0,
    startedAt: new Date().toISOString(),
    logs: {},
    restTimer: { active: false, secondsLeft: 0, durationDefault: 60, targetEndTime: null },
    status: "executing",
    bottomSheetSnap: "compact",
    transitionEndTime: null,
    ...overrides,
  };
}

describe("initSessionState", () => {
  it("creates a starting state for a plan", () => {
    const s = initSessionState({
      planId: "p-1",
      exercises: [makeExercise()],
      startedAt: "2026-05-14T10:00:00Z",
    });
    expect(s.planId).toBe("p-1");
    expect(s.currentIndex).toBe(0);
    expect(s.logs).toEqual({});
    expect(s.status).toBe("executing");
  });
});

describe("LOG_SET", () => {
  it("adds set to logs and activates rest timer when not last set", () => {
    const state = makeState();
    const next = sessionReducer(state, {
      type: "LOG_SET",
      payload: { exerciseId: "ex-1", log: makeLog(1) },
    });
    expect(next.logs["ex-1"]).toHaveLength(1);
    expect(next.restTimer.active).toBe(true);
    expect(next.restTimer.secondsLeft).toBe(60);
    expect(next.status).toBe("executing");
  });

  it("transitions to status=transitioning on last set of non-last exercise", () => {
    const state = makeState({
      logs: { "ex-1": [makeLog(1), makeLog(2)] }, // 2 sets done, 1 to go
    });
    const next = sessionReducer(state, {
      type: "LOG_SET",
      payload: { exerciseId: "ex-1", log: makeLog(3) },
    });
    expect(next.logs["ex-1"]).toHaveLength(3);
    expect(next.status).toBe("transitioning");
    expect(next.transitionEndTime).toBeGreaterThan(Date.now());
    expect(next.restTimer.active).toBe(false);
  });

  it("transitions to status=completed on last set of last exercise", () => {
    const state = makeState({
      currentIndex: 1,
      logs: {
        "ex-1": [makeLog(1), makeLog(2), makeLog(3)],
        "ex-2": [makeLog(1)],
      },
    });
    const next = sessionReducer(state, {
      type: "LOG_SET",
      payload: { exerciseId: "ex-2", log: makeLog(2) },
    });
    expect(next.status).toBe("completed");
    expect(next.restTimer.active).toBe(false);
  });
});

describe("TICK_TIMER", () => {
  it("decrements secondsLeft based on targetEndTime", () => {
    const future = Date.now() + 30_000;
    const state = makeState({
      restTimer: { active: true, secondsLeft: 60, durationDefault: 60, targetEndTime: future },
    });
    const next = sessionReducer(state, { type: "TICK_TIMER" });
    expect(next.restTimer.secondsLeft).toBeLessThanOrEqual(30);
    expect(next.restTimer.secondsLeft).toBeGreaterThanOrEqual(29);
  });

  it("deactivates timer when reaches zero", () => {
    const past = Date.now() - 1000;
    const state = makeState({
      restTimer: { active: true, secondsLeft: 1, durationDefault: 60, targetEndTime: past },
    });
    const next = sessionReducer(state, { type: "TICK_TIMER" });
    expect(next.restTimer.active).toBe(false);
    expect(next.restTimer.secondsLeft).toBe(0);
  });
});

describe("SKIP_REST", () => {
  it("clears active timer and resets state to executing", () => {
    const state = makeState({
      restTimer: { active: true, secondsLeft: 30, durationDefault: 60, targetEndTime: Date.now() + 30000 },
    });
    const next = sessionReducer(state, { type: "SKIP_REST" });
    expect(next.restTimer.active).toBe(false);
    expect(next.restTimer.secondsLeft).toBe(0);
    expect(next.status).toBe("executing");
  });
});

describe("EXTEND_REST_15S", () => {
  it("adds 15s to secondsLeft and pushes targetEndTime forward", () => {
    const now = Date.now();
    const state = makeState({
      restTimer: { active: true, secondsLeft: 30, durationDefault: 60, targetEndTime: now + 30000 },
    });
    const next = sessionReducer(state, { type: "EXTEND_REST_15S" });
    expect(next.restTimer.secondsLeft).toBe(45);
    expect(next.restTimer.targetEndTime).toBeGreaterThan(now + 44000);
  });

  it("caps at 5 minutes (300s)", () => {
    const state = makeState({
      restTimer: { active: true, secondsLeft: 295, durationDefault: 60, targetEndTime: Date.now() + 295000 },
    });
    const next = sessionReducer(state, { type: "EXTEND_REST_15S" });
    expect(next.restTimer.secondsLeft).toBe(300);
  });
});

describe("NEXT_EXERCISE / PREV_EXERCISE", () => {
  it("NEXT_EXERCISE increments currentIndex when not last", () => {
    const state = makeState({ currentIndex: 0 });
    const next = sessionReducer(state, { type: "NEXT_EXERCISE" });
    expect(next.currentIndex).toBe(1);
    expect(next.status).toBe("executing");
    expect(next.restTimer.active).toBe(false);
  });

  it("NEXT_EXERCISE clamps at last index", () => {
    const state = makeState({ currentIndex: 1 });
    const next = sessionReducer(state, { type: "NEXT_EXERCISE" });
    expect(next.currentIndex).toBe(1);
  });

  it("PREV_EXERCISE decrements currentIndex when not first", () => {
    const state = makeState({ currentIndex: 1 });
    const next = sessionReducer(state, { type: "PREV_EXERCISE" });
    expect(next.currentIndex).toBe(0);
  });

  it("PREV_EXERCISE clamps at zero", () => {
    const state = makeState({ currentIndex: 0 });
    const next = sessionReducer(state, { type: "PREV_EXERCISE" });
    expect(next.currentIndex).toBe(0);
  });
});

describe("FINISH_TRANSITION", () => {
  it("from transitioning, advances index and resets to executing", () => {
    const state = makeState({
      currentIndex: 0,
      status: "transitioning",
      transitionEndTime: Date.now() - 100,
    });
    const next = sessionReducer(state, { type: "FINISH_TRANSITION" });
    expect(next.currentIndex).toBe(1);
    expect(next.status).toBe("executing");
    expect(next.transitionEndTime).toBe(null);
  });
});

describe("PAUSE / RESUME", () => {
  it("PAUSE sets status=paused, RESUME back to executing", () => {
    const state = makeState();
    const paused = sessionReducer(state, { type: "PAUSE" });
    expect(paused.status).toBe("paused");
    const resumed = sessionReducer(paused, { type: "RESUME" });
    expect(resumed.status).toBe("executing");
  });
});

describe("SET_BOTTOM_SHEET_SNAP", () => {
  it("changes snap to expanded", () => {
    const state = makeState();
    const next = sessionReducer(state, { type: "SET_BOTTOM_SHEET_SNAP", payload: "expanded" });
    expect(next.bottomSheetSnap).toBe("expanded");
  });
});

describe("RESTORE_FROM_LOCAL_STORAGE", () => {
  it("replaces state entirely with payload", () => {
    const state = makeState();
    const restored = makeState({ currentIndex: 5, status: "paused" });
    const next = sessionReducer(state, { type: "RESTORE_FROM_LOCAL_STORAGE", payload: restored });
    expect(next.currentIndex).toBe(5);
    expect(next.status).toBe("paused");
  });
});
