-- One-time Apexy starter program: deterministic 30-day nutrition + workout plan.

ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS starter_training_level smallint
    CHECK (starter_training_level BETWEEN 1 AND 5),
  ADD COLUMN IF NOT EXISTS starter_nutrition_level smallint
    CHECK (starter_nutrition_level BETWEEN 1 AND 5),
  ADD COLUMN IF NOT EXISTS training_days_per_week smallint
    CHECK (training_days_per_week BETWEEN 2 AND 5),
  ADD COLUMN IF NOT EXISTS training_environment text
    CHECK (training_environment IN ('bodyweight', 'home_basic', 'gym')),
  ADD COLUMN IF NOT EXISTS starter_plan_whatsapp_opt_in boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.starter_plan_activations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL UNIQUE REFERENCES public.patients(id) ON DELETE CASCADE,
  nutrition_plan_id uuid REFERENCES public.nutrition_plans(id) ON DELETE SET NULL,
  workout_plan_ids uuid[] NOT NULL DEFAULT '{}',
  valid_from date NOT NULL,
  valid_until date NOT NULL,
  engine_version text NOT NULL,
  training_level smallint NOT NULL CHECK (training_level BETWEEN 1 AND 5),
  nutrition_level smallint NOT NULL CHECK (nutrition_level BETWEEN 1 AND 5),
  status text NOT NULL DEFAULT 'generating'
    CHECK (status IN ('generating', 'ready', 'blocked', 'failed')),
  whatsapp_status text NOT NULL DEFAULT 'not_requested'
    CHECK (whatsapp_status IN (
      'not_requested', 'pending', 'sent', 'partial', 'failed',
      'skipped_no_phone', 'skipped_no_consent'
    )),
  whatsapp_receipts jsonb NOT NULL DEFAULT '{}'::jsonb,
  error_json jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (valid_until >= valid_from)
);

CREATE INDEX IF NOT EXISTS starter_plan_activations_status_idx
  ON public.starter_plan_activations (status, created_at DESC);

ALTER TABLE public.starter_plan_activations
  DROP CONSTRAINT IF EXISTS starter_plan_activations_validity_30_days;
ALTER TABLE public.starter_plan_activations
  ADD CONSTRAINT starter_plan_activations_validity_30_days
  CHECK (valid_until = valid_from + 29);

ALTER TABLE public.starter_plan_activations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "patients read own starter activation" ON public.starter_plan_activations;
CREATE POLICY "patients read own starter activation"
  ON public.starter_plan_activations
  FOR SELECT
  USING (
    patient_id IN (
      SELECT p.id
      FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "patients create own starter activation" ON public.starter_plan_activations;
DROP POLICY IF EXISTS "patients update own starter activation" ON public.starter_plan_activations;

DROP TRIGGER IF EXISTS starter_plan_activations_updated_at ON public.starter_plan_activations;
CREATE TRIGGER starter_plan_activations_updated_at
  BEFORE UPDATE ON public.starter_plan_activations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

COMMENT ON TABLE public.starter_plan_activations IS
  'One deterministic, platform-funded 30-day starter plan per patient account.';
