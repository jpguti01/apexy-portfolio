-- Allow subscription checkouts to persist card payments created by Paddle.
-- Existing rows keep their current method; this only expands the allowed values.

ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS payment_method text NOT NULL DEFAULT 'pix';

ALTER TABLE public.payments
  DROP CONSTRAINT IF EXISTS payments_payment_method_check;

ALTER TABLE public.payments
  ADD CONSTRAINT payments_payment_method_check
  CHECK (payment_method IN ('pix', 'boleto', 'card'));

COMMENT ON COLUMN public.payments.payment_method IS
  'pix | boleto | card - method chosen by the payer in checkout';
