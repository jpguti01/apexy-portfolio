import { describe, it, expect } from "vitest";
import { computeMuscleIntensity } from "./muscle-intensity";
import type { CompletionExerciseLog } from "../types";

describe("computeMuscleIntensity", () => {
  it("retorna objeto vazio se nenhum exercício", () => {
    expect(computeMuscleIntensity([])).toEqual({});
  });

  it("retorna {} se exercícios sem sets logados", () => {
    const ex: CompletionExerciseLog[] = [{
      exerciseId: "x", exerciseName: "Supino",
      primaryMuscles: ["chest"], sets: [],
    }];
    expect(computeMuscleIntensity(ex)).toEqual({});
  });

  it("normaliza intensidade entre 0 e 1 com gamma 0.7", () => {
    const ex: CompletionExerciseLog[] = [
      { exerciseId: "a", exerciseName: "Supino", primaryMuscles: ["chest"],
        sets: [{ weightKg: 100, reps: 10 }, { weightKg: 100, reps: 10 }] },
      { exerciseId: "b", exerciseName: "Tríceps", primaryMuscles: ["triceps"],
        sets: [{ weightKg: 30, reps: 12 }] },
    ];
    const out = computeMuscleIntensity(ex);
    expect(out.chest).toBe(1);
    expect(out.triceps).toBeGreaterThan(0);
    expect(out.triceps).toBeLessThan(1);
    expect(out.triceps).toBeCloseTo(0.299, 2);
  });

  it("distribui carga em múltiplos grupos primários do exercício", () => {
    const ex: CompletionExerciseLog[] = [
      { exerciseId: "a", exerciseName: "Supino", primaryMuscles: ["chest", "triceps", "front_delts"],
        sets: [{ weightKg: 100, reps: 10 }] },
    ];
    const out = computeMuscleIntensity(ex);
    expect(out.chest).toBe(1);
    expect(out.triceps).toBe(1);
    expect(out.front_delts).toBe(1);
  });

  it("ignora sets com weightKg ou reps null/0", () => {
    const ex: CompletionExerciseLog[] = [
      { exerciseId: "a", exerciseName: "x", primaryMuscles: ["chest"],
        sets: [{ weightKg: 0, reps: 10 }, { weightKg: 100, reps: 0 }, { weightKg: null, reps: 10 }] },
    ];
    expect(computeMuscleIntensity(ex)).toEqual({});
  });

  it("bodyweight (weightKg=null) não contabiliza intensidade — out of scope v1", () => {
    const ex: CompletionExerciseLog[] = [
      { exerciseId: "a", exerciseName: "Flexão", primaryMuscles: ["chest"],
        sets: [{ weightKg: null, reps: 15 }] },
    ];
    expect(computeMuscleIntensity(ex)).toEqual({});
  });
});
