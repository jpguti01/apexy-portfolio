-- Smart Builder Fase 5 — persiste library_id nas rows de exercícios do plano.
-- Sem esse campo, os botões substitute/regr/prog/heatmap perdem o anchor após save+reload.
-- Aditiva e idempotente.

ALTER TABLE public.workout_plan_exercises
  ADD COLUMN IF NOT EXISTS library_id uuid
    REFERENCES public.exercise_library(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS workout_plan_exercises_library_id_idx
  ON public.workout_plan_exercises (library_id) WHERE library_id IS NOT NULL;

COMMENT ON COLUMN public.workout_plan_exercises.library_id IS
  'FK opcional pra exercise_library; permite substitute/regression/progression e mapa de calor de volume.';
