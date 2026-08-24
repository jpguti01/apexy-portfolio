import { z } from 'zod';
import {
  MEAL_TYPES,
  MUSCLE_GROUPS,
  DIFFICULTIES,
  EQUIPMENTS,
  INTERACT_ACTIONS,
} from './types';

const TitleSchema = z.string().min(3).max(120);
const DescSchema = z.string().max(2000).optional();
const UrlSchema = z.string().url().optional();
const TagSlugSchema = z.string().regex(/^[a-z0-9-]{2,40}$/);
const MacroNum = z.number().min(0).max(5000).optional();

export const PublishRecipeSchema = z.object({
  title: TitleSchema,
  description: DescSchema,
  cover_url: UrlSchema,
  meal_type: z.enum(MEAL_TYPES).optional(),
  prep_min: z.number().int().min(1).max(600).optional(),
  servings: z.number().int().min(1).max(20).default(1),
  macros: z
    .object({
      kcal: MacroNum,
      protein_g: MacroNum,
      carb_g: MacroNum,
      fat_g: MacroNum,
    })
    .partial()
    .optional(),
  diet_flags: z
    .array(z.string())
    .max(8)
    .default([])
    .transform((arr) => arr.map((s) => s.trim().toLowerCase()).filter(Boolean)),
  ingredients: z
    .array(
      z.object({
        food_name: z.string().min(1).max(120),
        amount: z.string().min(1).max(60),
        taco_code: z.string().optional(),
      })
    )
    .min(1)
    .max(30),
  steps: z
    .array(
      z.object({
        text: z.string().min(1).max(500),
      })
    )
    .min(1)
    .max(20),
  tag_slugs: z.array(TagSlugSchema).max(10).default([]),
});

export type PublishRecipeInput = z.input<typeof PublishRecipeSchema>;
export type PublishRecipeData = z.output<typeof PublishRecipeSchema>;

export const PublishWorkoutSchema = z.object({
  title: TitleSchema,
  description: DescSchema,
  cover_url: UrlSchema,
  duration_min: z.number().int().min(5).max(300),
  muscle_groups: z.array(z.enum(MUSCLE_GROUPS)).min(1).max(6),
  difficulty: z.enum(DIFFICULTIES).optional(),
  equipment: z.enum(EQUIPMENTS).optional(),
  exercises: z
    .array(
      z.object({
        name: z.string().min(1).max(120),
        sets: z.number().int().min(1).max(20).optional(),
        reps: z.string().max(40).optional(),
        rest_s: z.number().int().min(0).max(600).optional(),
        notes: z.string().max(500).optional(),
      })
    )
    .min(1)
    .max(40),
  tag_slugs: z.array(TagSlugSchema).max(10).default([]),
});

export type PublishWorkoutInput = z.input<typeof PublishWorkoutSchema>;
export type PublishWorkoutData = z.output<typeof PublishWorkoutSchema>;

export const InteractActionSchema = z.object({
  content_id: z.string().uuid(),
  action: z.enum(INTERACT_ACTIONS),
});

export const AddToPlanSchema = z.object({
  content_id: z.string().uuid(),
  kind: z.enum(['meal_free', 'workout_extra']),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  notes: z.string().max(280).optional(),
});

export const SearchParamsSchema = z.object({
  q: z.string().max(120).optional(),
  kind: z.enum(['recipe', 'workout']).optional(),
  meal_type: z.enum(MEAL_TYPES).optional(),
  muscle_group: z.enum(MUSCLE_GROUPS).optional(),
  difficulty: z.enum(DIFFICULTIES).optional(),
  equipment: z.enum(EQUIPMENTS).optional(),
  diet_flags: z.array(z.string()).max(4).optional(),
  max_duration_min: z.number().int().min(1).max(300).optional(),
  min_protein_g: z.number().min(0).max(500).optional(),
  cursor: z.string().optional(),
  limit: z
    .number()
    .int()
    .min(1)
    .max(50)
    .default(20)
    .transform((n) => Math.min(n, 50)),
});

export type SearchParams = z.output<typeof SearchParamsSchema>;
