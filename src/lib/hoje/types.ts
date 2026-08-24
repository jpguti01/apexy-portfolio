// Discriminated unions para os estados do /hoje hero zone.

export type WorkoutHeroPlan = {
  id: string;
  title: string;
  description: string | null;
  day_of_week: string | null;
  exerciseCount: number;
  estimatedMinutes: number;
  defaultSetsAvg: number;
};

export type WorkoutHeroFirstExercise = {
  library_id: string | null;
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
};

export type WorkoutHeroCompletion = {
  id: string;
  duration_min: number | null;
  total_volume_kg: number;
};

export type WorkoutHeroState =
  | { kind: "default"; plan: WorkoutHeroPlan; firstExercise: WorkoutHeroFirstExercise }
  | { kind: "rest" }
  | { kind: "completed"; plan: WorkoutHeroPlan; completion: WorkoutHeroCompletion }
  | { kind: "no-library"; plan: WorkoutHeroPlan };

export type CheckinMood = "good" | "neutral" | "bad";

export type CheckinState =
  | { kind: "not-done" }
  | { kind: "done"; mood: CheckinMood | null; weightKg: number | null };
