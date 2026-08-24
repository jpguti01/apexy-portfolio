-- ============================================================
-- MIGRATION 005 — Meal completions + per-day workout dedupe
-- ============================================================

-- 1. Meal completions (patient marks a prescribed meal done on a given day)
CREATE TABLE IF NOT EXISTS public.meal_completions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id    UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  plan_meal_id  UUID NOT NULL REFERENCES public.nutrition_plan_meals(id) ON DELETE CASCADE,
  date          DATE NOT NULL DEFAULT (now() AT TIME ZONE 'America/Sao_Paulo')::date,
  completed_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (patient_id, plan_meal_id, date)
);

CREATE INDEX IF NOT EXISTS idx_meal_completions_patient_date
  ON public.meal_completions(patient_id, date DESC);

ALTER TABLE public.meal_completions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "meal_completions_select_own"
  ON public.meal_completions FOR SELECT TO authenticated
  USING (
    patient_id IN (
      SELECT p.id FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

CREATE POLICY "meal_completions_insert_own"
  ON public.meal_completions FOR INSERT TO authenticated
  WITH CHECK (
    patient_id IN (
      SELECT p.id FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

CREATE POLICY "meal_completions_delete_own"
  ON public.meal_completions FOR DELETE TO authenticated
  USING (
    patient_id IN (
      SELECT p.id FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

CREATE POLICY "meal_completions_manage_doctor"
  ON public.meal_completions FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles pr
      WHERE pr.user_id = auth.uid()
        AND pr.role IN ('doctor', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles pr
      WHERE pr.user_id = auth.uid()
        AND pr.role IN ('doctor', 'admin')
    )
  );

-- 2. Add `date` column + unique constraint to workout_completions for per-day dedupe
ALTER TABLE public.workout_completions
  ADD COLUMN IF NOT EXISTS date DATE
  NOT NULL DEFAULT (now() AT TIME ZONE 'America/Sao_Paulo')::date;

CREATE INDEX IF NOT EXISTS idx_workout_completions_patient_date
  ON public.workout_completions(patient_id, date DESC);

-- Unique only for plan-based completions; avulso entries (plan_id NULL) can repeat
CREATE UNIQUE INDEX IF NOT EXISTS uniq_workout_completions_plan_day
  ON public.workout_completions(patient_id, plan_id, date)
  WHERE plan_id IS NOT NULL;

-- Allow patients to delete (undo) their own completions
CREATE POLICY "workout_completions_delete_own"
  ON public.workout_completions FOR DELETE TO authenticated
  USING (
    patient_id IN (
      SELECT p.id FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );
