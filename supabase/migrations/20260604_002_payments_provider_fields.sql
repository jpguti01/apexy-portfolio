-- Generic billing provider fields for international checkout providers.
-- AbacatePay-specific columns remain in place for the Brazilian PIX/boleto flow.

ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS provider text DEFAULT 'abacatepay',
  ADD COLUMN IF NOT EXISTS provider_payment_id text,
  ADD COLUMN IF NOT EXISTS provider_checkout_url text,
  ADD COLUMN IF NOT EXISTS provider_customer_id text,
  ADD COLUMN IF NOT EXISTS provider_subscription_id text,
  ADD COLUMN IF NOT EXISTS provider_status text;

COMMENT ON COLUMN public.payments.provider IS
  'Billing provider used to create the payment, such as abacatepay, paddle, or stripe.';
COMMENT ON COLUMN public.payments.provider_payment_id IS
  'Provider-side transaction/payment identifier.';
COMMENT ON COLUMN public.payments.provider_checkout_url IS
  'Provider-hosted checkout URL, when available.';
COMMENT ON COLUMN public.payments.provider_customer_id IS
  'Provider-side customer identifier.';
COMMENT ON COLUMN public.payments.provider_subscription_id IS
  'Provider-side subscription identifier, when the payment starts or renews a subscription.';
COMMENT ON COLUMN public.payments.provider_status IS
  'Last raw status received from the provider.';

CREATE INDEX IF NOT EXISTS payments_provider_payment_id_idx
  ON public.payments (provider, provider_payment_id)
  WHERE provider_payment_id IS NOT NULL;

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
  UNIQUE (provider, event_id)
);

COMMENT ON TABLE public.billing_webhook_events IS
  'Idempotency/audit table for billing provider webhooks.';
