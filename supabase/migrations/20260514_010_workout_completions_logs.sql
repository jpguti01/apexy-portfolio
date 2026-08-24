-- Workout Execution Screen — A2
-- duration_min ja existe desde 20260418_004; aditivo so nos 2 campos novos.
-- Idempotente.

ALTER TABLE public.workout_completions
  ADD COLUMN IF NOT EXISTS logs_json  jsonb        DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS started_at timestamptz;

CREATE INDEX IF NOT EXISTS workout_completions_started_at_idx
  ON public.workout_completions (patient_id, started_at)
  WHERE started_at IS NOT NULL;

COMMENT ON COLUMN public.workout_completions.logs_json IS
  'JSON com [{exercise_id, exercise_name, library_id, sets: SetLog[]}] da sessao.';
COMMENT ON COLUMN public.workout_completions.started_at IS
  'Quando o paciente abriu a tela /executar; pareado com completed_at para idempotency.';
