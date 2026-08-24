-- Billing webhook receipts are server-side security records. Clients must never
-- be able to forge, update, or delete idempotency state.
-- These columns were introduced in legacy-dated migrations that are not present
-- in every production history, so this migration is intentionally self-contained.
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS customer_country text,
  ADD COLUMN IF NOT EXISTS pricing_country text,
  ADD COLUMN IF NOT EXISTS display_currency text,
  ADD COLUMN IF NOT EXISTS display_amount_cents int CHECK (display_amount_cents IS NULL OR display_amount_cents >= 0),
  ADD COLUMN IF NOT EXISTS checkout_currency text DEFAULT 'BRL',
  ADD COLUMN IF NOT EXISTS checkout_amount_cents int CHECK (checkout_amount_cents IS NULL OR checkout_amount_cents >= 0),
  ADD COLUMN IF NOT EXISTS provider text DEFAULT 'abacatepay',
  ADD COLUMN IF NOT EXISTS provider_payment_id text,
  ADD COLUMN IF NOT EXISTS provider_checkout_url text,
  ADD COLUMN IF NOT EXISTS provider_customer_id text,
  ADD COLUMN IF NOT EXISTS provider_subscription_id text,
  ADD COLUMN IF NOT EXISTS provider_status text;

CREATE INDEX IF NOT EXISTS payments_pricing_country_idx
  ON public.payments (pricing_country)
  WHERE pricing_country IS NOT NULL;

CREATE INDEX IF NOT EXISTS payments_provider_subscription_id_idx
  ON public.payments (provider, provider_subscription_id)
  WHERE provider_subscription_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.billing_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  event_id text NOT NULL,
  event_type text NOT NULL,
  status text NOT NULL DEFAULT 'processed',
  payload_hash text,
  processed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, event_id)
);

ALTER TABLE public.billing_webhook_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.billing_webhook_events FROM anon, authenticated;

ALTER TABLE public.billing_webhook_events
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- A provider transaction identifies exactly one local payment. This also makes
-- concurrent checkout persistence fail closed instead of creating duplicates.
CREATE UNIQUE INDEX IF NOT EXISTS payments_provider_payment_unique_idx
  ON public.payments (provider, provider_payment_id)
  WHERE provider_payment_id IS NOT NULL;

COMMENT ON TABLE public.billing_webhook_events IS
  'Server-only idempotency and audit receipts for signed billing webhooks.';

COMMENT ON COLUMN public.payments.checkout_amount_cents IS
  'Final amount sent to the checkout provider, in checkout_currency minor units, after discounts.';
