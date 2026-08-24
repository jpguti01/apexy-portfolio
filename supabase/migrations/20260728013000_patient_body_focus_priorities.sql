ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS body_focus_priorities jsonb NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.patients.body_focus_priorities IS
  'Per-region onboarding training priority. Values: primary or secondary.';

ALTER TABLE public.patients
  ADD CONSTRAINT patients_body_focus_priorities_object_check
  CHECK (jsonb_typeof(body_focus_priorities) = 'object') NOT VALID;

ALTER TABLE public.patients
  VALIDATE CONSTRAINT patients_body_focus_priorities_object_check;
