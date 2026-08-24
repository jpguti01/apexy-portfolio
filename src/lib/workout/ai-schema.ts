import { z } from 'zod'

export const ExerciseSchema = z.object({
  name: z.string().min(2).max(80),
  muscle_group: z.string().min(2).max(40),
  sets: z.number().int().min(1).max(10),
  reps: z.string().min(1).max(20),
  rest_seconds: z.number().int().min(0).max(600),
  notes: z.string().max(200).optional(),
})

export const DaySchema = z.object({
  day_label: z.string().min(1).max(20),
  title: z.string().min(2).max(80),
  estimated_duration_min: z.number().int().min(10).max(180),
  exercises: z.array(ExerciseSchema).min(1).max(15),
})

export const WorkoutPlanSchema = z.object({
  weekly_split: z.array(DaySchema).min(1).max(7),
})

export type WorkoutPlan = z.infer<typeof WorkoutPlanSchema>
export type WorkoutDay = z.infer<typeof DaySchema>
export type WorkoutExercise = z.infer<typeof ExerciseSchema>
