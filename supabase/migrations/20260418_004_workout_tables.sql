-- ============================================================
-- MIGRATION 004 — Workout plans, exercises & completions
-- ============================================================

-- 1. Workout plans (prescribed by doctor/specialist)
CREATE TABLE IF NOT EXISTS public.workout_plans (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id    UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  created_by    UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  title         TEXT NOT NULL,
  description   TEXT,
  day_of_week   TEXT CHECK (day_of_week IN ('seg','ter','qua','qui','sex','sab','dom')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Exercises within a plan
CREATE TABLE IF NOT EXISTS public.workout_plan_exercises (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id      UUID NOT NULL REFERENCES public.workout_plans(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  sets         INT,
  reps         TEXT,
  rest_seconds INT,
  notes        TEXT,
  sort_order   INT NOT NULL DEFAULT 0
);

-- 3. Completions (patient logs a workout session)
CREATE TABLE IF NOT EXISTS public.workout_completions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id   UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  plan_id      UUID REFERENCES public.workout_plans(id) ON DELETE SET NULL,
  title        TEXT NOT NULL DEFAULT 'Treino',
  duration_min INT,
  notes        TEXT,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Indexes
CREATE INDEX IF NOT EXISTS idx_workout_plans_patient    ON public.workout_plans(patient_id);
CREATE INDEX IF NOT EXISTS idx_workout_exercises_plan   ON public.workout_plan_exercises(plan_id);
CREATE INDEX IF NOT EXISTS idx_workout_completions_patient ON public.workout_completions(patient_id, completed_at DESC);

-- 5. RLS
ALTER TABLE public.workout_plans        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_plan_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_completions  ENABLE ROW LEVEL SECURITY;

-- Patients can read their own plans and exercises
CREATE POLICY "workout_plans_select_own"
  ON public.workout_plans FOR SELECT TO authenticated
  USING (
    patient_id IN (
      SELECT p.id FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

CREATE POLICY "workout_exercises_select_own"
  ON public.workout_plan_exercises FOR SELECT TO authenticated
  USING (
    plan_id IN (
      SELECT wp.id FROM public.workout_plans wp
      JOIN public.patients p ON p.id = wp.patient_id
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

-- Patients can insert their own completions
CREATE POLICY "workout_completions_select_own"
  ON public.workout_completions FOR SELECT TO authenticated
  USING (
    patient_id IN (
      SELECT p.id FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

CREATE POLICY "workout_completions_insert_own"
  ON public.workout_completions FOR INSERT TO authenticated
  WITH CHECK (
    patient_id IN (
      SELECT p.id FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

-- Doctors/admins can manage all plans and exercises
CREATE POLICY "workout_plans_manage_doctor"
  ON public.workout_plans FOR ALL TO authenticated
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

CREATE POLICY "workout_exercises_manage_doctor"
  ON public.workout_plan_exercises FOR ALL TO authenticated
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
