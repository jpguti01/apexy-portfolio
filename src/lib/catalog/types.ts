import type { Database } from '@/types/database';

export type ContentItem = Database['public']['Tables']['content_items']['Row'];
export type ContentRecipeDetails = Database['public']['Tables']['content_recipe_details']['Row'];
export type ContentWorkoutDetails = Database['public']['Tables']['content_workout_details']['Row'];
export type ContentInteraction = Database['public']['Tables']['content_interactions']['Row'];
export type CreatorProfile = Database['public']['Tables']['creator_profiles']['Row'];

export const MEAL_TYPES = [
  'cafe',
  'almoco',
  'jantar',
  'lanche',
  'pre_treino',
  'pos_treino',
  'sobremesa',
  'shake',
] as const;
export type MealType = (typeof MEAL_TYPES)[number];

export const MUSCLE_GROUPS = [
  'peito',
  'costas',
  'ombro',
  'perna',
  'core',
  'braco',
  'triceps',
  'biceps',
  'gluteos',
  'cardio',
] as const;
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

export const DIFFICULTIES = ['iniciante', 'intermediario', 'avancado'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const EQUIPMENTS = ['livre', 'casa', 'academia_basica', 'academia_completa'] as const;
export type Equipment = (typeof EQUIPMENTS)[number];

export const INTERACT_ACTIONS = [
  'like',
  'unlike',
  'save',
  'unsave',
  'add_to_plan',
  'share',
] as const;
export type InteractAction = (typeof INTERACT_ACTIONS)[number];

export interface ContentCardData {
  id: string;
  slug: string;
  kind: 'recipe' | 'workout';
  title: string;
  cover_url: string | null;
  creator: { handle: string; rank: CreatorProfile['rank'] };
  recipe?: {
    kcal: number | null;
    protein_g: number | null;
    prep_min: number | null;
    meal_type: MealType | null;
  };
  workout?: {
    duration_min: number;
    difficulty: Difficulty | null;
    muscle_groups: string[];
  };
  counts: { saves: number; adds: number };
}
