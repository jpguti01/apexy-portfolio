import type { CompletionExerciseLog, MuscleGroup } from "../types";

const GAMMA = 0.7;

export function computeMuscleIntensity(
  exercises: readonly CompletionExerciseLog[],
): Partial<Record<MuscleGroup, number>> {
  const rawLoad: Partial<Record<MuscleGroup, number>> = {};

  for (const ex of exercises) {
    let exerciseLoad = 0;
    for (const set of ex.sets) {
      const w = set.weightKg ?? 0;
      const r = set.reps ?? 0;
      if (w > 0 && r > 0) exerciseLoad += w * r;
    }
    if (exerciseLoad === 0) continue;
    for (const g of ex.primaryMuscles) {
      rawLoad[g] = (rawLoad[g] ?? 0) + exerciseLoad;
    }
  }

  const max = Math.max(0, ...Object.values(rawLoad));
  if (max === 0) return {};

  const out: Partial<Record<MuscleGroup, number>> = {};
  for (const [g, load] of Object.entries(rawLoad)) {
    out[g as MuscleGroup] = Math.pow(load / max, GAMMA);
  }
  return out;
}
