-- Specialist payout automation preferences.
-- Apexy keeps an internal balance and generates automatic PIX transfers when
-- the specialist is eligible, instead of exposing a manual transfer request.

ALTER TABLE public.doctors
  ADD COLUMN IF NOT EXISTS payout_auto_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS payout_minimum_cents integer NOT NULL DEFAULT 1000,
  ADD COLUMN IF NOT EXISTS payout_terms_accepted_at timestamptz;

ALTER TABLE public.doctors
  DROP CONSTRAINT IF EXISTS doctors_payout_minimum_cents_check;

ALTER TABLE public.doctors
  ADD CONSTRAINT doctors_payout_minimum_cents_check
  CHECK (payout_minimum_cents >= 0 AND payout_minimum_cents <= 500000);

COMMENT ON COLUMN public.doctors.payout_auto_enabled IS
  'Controls whether Apexy should create automatic PIX payouts for this specialist.';

COMMENT ON COLUMN public.doctors.payout_minimum_cents IS
  'Minimum specialist balance, in cents, required before the automatic payout batch creates a transfer.';

COMMENT ON COLUMN public.doctors.payout_terms_accepted_at IS
  'When the specialist last saved/accepted automatic payout settings.';
