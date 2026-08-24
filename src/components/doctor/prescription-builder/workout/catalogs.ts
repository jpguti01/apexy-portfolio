// src/components/doctor/prescription-builder/workout/catalogs.ts
export const WORKOUT_TITLE_TEMPLATES = [
  "Hipertrofia A/B",
  "Hipertrofia A/B/C",
  "Full Body Iniciante",
  "Funcional",
  "Cardio + Força",
  "Reabilitação",
  "Mobilidade",
  "Pré-temporada",
] as const;

export const MUSCLE_GROUPS = [
  "peito", "costas", "ombro", "biceps", "triceps",
  "quadriceps", "posterior", "gluteo", "panturrilha",
  "abdomen", "funcional", "mobilidade",
] as const;

export const EQUIPMENT_OPTIONS = [
  "barra", "halteres", "kettlebell", "polia", "máquina",
  "peso corporal", "banda", "anilha", "elástico",
] as const;

export type WorkoutTitleTemplate = (typeof WORKOUT_TITLE_TEMPLATES)[number];
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];
export type Equipment = (typeof EQUIPMENT_OPTIONS)[number];
