import { describe, it, expect } from "vitest";
import { computeWorkoutOfDay, type RawPlan, type RawCompletion } from "./compute-workout-of-day";

function makeRawPlan(overrides: Partial<RawPlan> = {}): RawPlan {
  return {
    id: "plan-1",
    title: "Treino A",
    description: "Peito + Tríceps",
    day_of_week: "qui",
    created_at: "2026-05-14T10:00:00Z",
    exercises: [
      { library_id: "lib-1", default_sets: 4, default_rest_seconds: 90 },
      { library_id: "lib-2", default_sets: 3, default_rest_seconds: 60 },
    ],
    firstExerciseLibrary: {
      id: "lib-1",
      model_url: "https://example.com/m.glb",
      animation_clip: "squat",
      animation_status: "mixamo_ready",
      camera_preset: "three_quarter",
      playback_speed: 1,
      preview_url: "https://example.com/p.webm",
      thumbnail_url: "https://example.com/t.png",
      image_start_url: "https://example.com/start.png",
      image_end_url: "https://example.com/end.png",
      media_source: "blender_avatar",
      media_review_status: "approved",
    },
    ...overrides,
  };
}

function makeCompletion(planId: string, completedAt: string): RawCompletion {
  return {
    id: "c-1",
    plan_id: planId,
    completed_at: completedAt,
    duration_min: 47,
    logs_json: {
      "ex-1": [
        { setNumber: 1, weightKg: 60, reps: 10, loggedAt: completedAt },
        { setNumber: 2, weightKg: 60, reps: 10, loggedAt: completedAt },
      ],
    },
  };
}

describe("computeWorkoutOfDay", () => {
  it("returns kind=rest when no plans match today's day_of_week", () => {
    const result = computeWorkoutOfDay({
      plans: [makeRawPlan({ day_of_week: "seg" })],
      completions: [],
      today: new Date("2026-05-14T15:00:00Z"), // qui
    });
    expect(result.kind).toBe("rest");
  });

  it("returns kind=rest when matching plan has zero exercises", () => {
    const result = computeWorkoutOfDay({
      plans: [makeRawPlan({ exercises: [] })],
      completions: [],
      today: new Date("2026-05-14T15:00:00Z"),
    });
    expect(result.kind).toBe("rest");
  });

  it("returns kind=completed when there's a workout_completion today for matching plan", () => {
    const plan = makeRawPlan();
    const completion = makeCompletion(plan.id, "2026-05-14T16:30:00Z");
    const result = computeWorkoutOfDay({
      plans: [plan],
      completions: [completion],
      today: new Date("2026-05-14T18:00:00Z"),
    });
    expect(result.kind).toBe("completed");
    if (result.kind === "completed") {
      expect(result.plan.id).toBe(plan.id);
      expect(result.completion.duration_min).toBe(47);
      expect(result.completion.total_volume_kg).toBe(1200); // 60*10 + 60*10
    }
  });

  it("returns kind=no-library when first exercise lacks library_id", () => {
    const plan = makeRawPlan({
      exercises: [{ library_id: null, default_sets: 3, default_rest_seconds: 60 }],
      firstExerciseLibrary: null,
    });
    const result = computeWorkoutOfDay({
      plans: [plan],
      completions: [],
      today: new Date("2026-05-14T10:00:00Z"),
    });
    expect(result.kind).toBe("no-library");
  });

  it("returns kind=default with first exercise library data in happy path", () => {
    const plan = makeRawPlan();
    const result = computeWorkoutOfDay({
      plans: [plan],
      completions: [],
      today: new Date("2026-05-14T10:00:00Z"),
    });
    expect(result.kind).toBe("default");
    if (result.kind === "default") {
      expect(result.plan.id).toBe(plan.id);
      expect(result.plan.exerciseCount).toBe(2);
      expect(result.plan.defaultSetsAvg).toBe(4); // round((4+3)/2) = 4
      expect(result.firstExercise.model_url).toBe("https://example.com/m.glb");
      expect(result.firstExercise.animation_clip).toBe("squat");
    }
  });

  it("picks most recent plan when multiple match same day_of_week", () => {
    const older = makeRawPlan({ id: "plan-old", title: "Treino velho", created_at: "2026-05-01T10:00:00Z" });
    const newer = makeRawPlan({ id: "plan-new", title: "Treino novo", created_at: "2026-05-14T10:00:00Z" });
    const result = computeWorkoutOfDay({
      plans: [older, newer],
      completions: [],
      today: new Date("2026-05-14T15:00:00Z"),
    });
    expect(result.kind).toBe("default");
    if (result.kind === "default") {
      expect(result.plan.id).toBe("plan-new");
    }
  });

  it("ignores completions from other days", () => {
    const plan = makeRawPlan();
    const oldCompletion = makeCompletion(plan.id, "2026-05-10T16:00:00Z"); // 4 days ago
    const result = computeWorkoutOfDay({
      plans: [plan],
      completions: [oldCompletion],
      today: new Date("2026-05-14T18:00:00Z"),
    });
    expect(result.kind).toBe("default");
  });
});
