-- supabase/migrations/20260424_002_patient_regen_columns.sql
ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS last_nutrition_regen_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_workout_regen_at TIMESTAMPTZ;
