import { z } from 'zod';

export const MealType = z.enum([
  'cafe', 'lanche_manha', 'almoco', 'lanche_tarde', 'jantar',
]);

export const FoodItem = z.object({
  name: z.string().min(1),
  qty: z.string().min(1),
  kcal: z.number().min(0),
  p: z.number().min(0),
  c: z.number().min(0),
  f: z.number().min(0),
});

export const MealOption = z.object({
  name: z.string().min(1),
  foods: z.array(FoodItem).min(1),
});

export const Meal = z.object({
  type: MealType,
  time: z.string().regex(/^\d{2}:\d{2}$/, 'time must be HH:MM'),
  options: z.array(MealOption).min(1).max(3),
});

export const DayPlan = z.object({
  day: z.number().int().min(1).max(7),
  meals: z.array(Meal).length(5),
});

export const PlanResponseSchema = z.object({
  days: z.array(DayPlan).length(7),
  warnings: z.array(z.string()).default([]),
});

export type PlanResponse = z.infer<typeof PlanResponseSchema>;
export type DayPlanT = z.infer<typeof DayPlan>;
export type MealT = z.infer<typeof Meal>;
export type MealOptionT = z.infer<typeof MealOption>;
export type FoodItemT = z.infer<typeof FoodItem>;
export type MealTypeT = z.infer<typeof MealType>;
