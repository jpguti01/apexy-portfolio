-- Biblioteca de exercícios — espelho funcional de food_library.
-- Gate por tier (free / pro / master) e privacidade por doctor.
-- UNIQUE (name, muscle_group, doctor_id) habilita ON CONFLICT do seed.

CREATE TABLE IF NOT EXISTS public.exercise_library (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name                  text NOT NULL,
  muscle_group          text NOT NULL,
  equipment             text,
  default_sets          integer,
  default_reps          text,
  default_rest_seconds  integer,
  notes                 text,
  brand                 text,
  required_tier         text NOT NULL DEFAULT 'free'
                          CHECK (required_tier IN ('free', 'pro', 'master')),
  is_public             boolean NOT NULL DEFAULT TRUE,
  doctor_id             uuid REFERENCES public.doctors(id) ON DELETE CASCADE,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT exercise_library_uniq_name_muscle_doctor
    UNIQUE NULLS NOT DISTINCT (name, muscle_group, doctor_id)
);

CREATE INDEX IF NOT EXISTS exercise_library_name_idx
  ON public.exercise_library (lower(name));

CREATE INDEX IF NOT EXISTS exercise_library_muscle_idx
  ON public.exercise_library (muscle_group);

CREATE INDEX IF NOT EXISTS exercise_library_public_tier_idx
  ON public.exercise_library (required_tier)
  WHERE is_public = true;

CREATE INDEX IF NOT EXISTS exercise_library_doctor_idx
  ON public.exercise_library (doctor_id)
  WHERE doctor_id IS NOT NULL;

ALTER TABLE public.exercise_library ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "exercise_library_public_read" ON public.exercise_library;
CREATE POLICY "exercise_library_public_read" ON public.exercise_library
  FOR SELECT USING (is_public = true);

DROP POLICY IF EXISTS "exercise_library_doctor_own" ON public.exercise_library;
CREATE POLICY "exercise_library_doctor_own" ON public.exercise_library
  FOR SELECT USING (
    doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "exercise_library_doctor_insert" ON public.exercise_library;
CREATE POLICY "exercise_library_doctor_insert" ON public.exercise_library
  FOR INSERT WITH CHECK (
    doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "exercise_library_doctor_update" ON public.exercise_library;
CREATE POLICY "exercise_library_doctor_update" ON public.exercise_library
  FOR UPDATE USING (
    doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "exercise_library_doctor_delete" ON public.exercise_library;
CREATE POLICY "exercise_library_doctor_delete" ON public.exercise_library
  FOR DELETE USING (
    doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
  );
