// src/lib/share-card/types.ts

export type Variant = "heatmap" | "spotlight" | "splits";

export type MuscleGroup =
  | "chest" | "front_delts" | "side_delts" | "rear_delts"
  | "biceps" | "triceps" | "forearms"
  | "abs" | "obliques"
  | "traps" | "lats" | "lower_back"
  | "glutes" | "quads" | "hamstrings" | "calves";

export const ALL_MUSCLE_GROUPS: readonly MuscleGroup[] = [
  "chest", "front_delts", "side_delts", "rear_delts",
  "biceps", "triceps", "forearms",
  "abs", "obliques",
  "traps", "lats", "lower_back",
  "glutes", "quads", "hamstrings", "calves",
] as const;

export type HighlightType = "pr" | "streak" | "volume_month" | "hr_zone4" | "duration_week" | "generic";

export interface Highlight {
  type: HighlightType;
  label: string;
  detail: string;
}

export interface CompletionLogSet {
  weightKg?: number | null;
  reps?: number | null;
}

export interface CompletionExerciseLog {
  exerciseId: string;
  exerciseName: string;
  primaryMuscles: MuscleGroup[];
  sets: CompletionLogSet[];
}

export interface ShareCardInput {
  patientName: string;
  patientHandle?: string | null;
  patientAvatarUrl?: string | null;
  workoutTitle: string;
  date: Date;
  durationMin: number;
  totalVolumeKg: number;
  exercisesCount: number;
  exercises: CompletionExerciseLog[];
  highlight: Highlight;
  hr?: {
    avgBpm: number;
    maxBpm: number;
    z4Minutes: number;
  } | null;
  pumpShotDataUrl?: string | null;
}
