-- Apex Global pricing metadata.
-- Keeps existing payments.amount behavior intact and adds optional audit fields
-- for country-aware display pricing vs the current BRL checkout provider.

ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS customer_country text,
  ADD COLUMN IF NOT EXISTS pricing_country text,
  ADD COLUMN IF NOT EXISTS display_currency text,
  ADD COLUMN IF NOT EXISTS display_amount_cents int CHECK (display_amount_cents IS NULL OR display_amount_cents >= 0),
  ADD COLUMN IF NOT EXISTS checkout_currency text DEFAULT 'BRL',
  ADD COLUMN IF NOT EXISTS checkout_amount_cents int CHECK (checkout_amount_cents IS NULL OR checkout_amount_cents >= 0);

COMMENT ON COLUMN public.payments.customer_country IS
  'ISO-3166 alpha-2 country detected/chosen for the customer at checkout time.';
COMMENT ON COLUMN public.payments.pricing_country IS
  'Country price book used at checkout time. Unsupported countries fall back to the universal USD book.';
COMMENT ON COLUMN public.payments.display_currency IS
  'Currency shown to the customer before checkout.';
COMMENT ON COLUMN public.payments.display_amount_cents IS
  'Regional display amount in display_currency minor units before coupon.';
COMMENT ON COLUMN public.payments.checkout_currency IS
  'Currency actually sent to the active checkout provider. Current AbacatePay flow uses BRL.';
COMMENT ON COLUMN public.payments.checkout_amount_cents IS
  'Gross checkout amount in checkout_currency minor units before coupon.';

CREATE INDEX IF NOT EXISTS payments_pricing_country_idx
  ON public.payments (pricing_country)
  WHERE pricing_country IS NOT NULL;
