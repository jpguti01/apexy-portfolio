-- Suporta cobranças anuais (17% off) além das mensais.
-- billing_period é decidido no checkout e armazenado no payment.
-- Webhook lê pra calcular extensão correta de subscription_expires_at.

ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS billing_period text NOT NULL DEFAULT 'monthly'
  CHECK (billing_period IN ('monthly', 'yearly'));

CREATE INDEX IF NOT EXISTS payments_billing_period_idx
  ON public.payments (billing_period)
  WHERE billing_period = 'yearly';
