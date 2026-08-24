-- Integrations Hub: API tokens, webhooks (outbound), iCal feed, marketing pixels
-- Idempotent — safe to re-run.

-- =========================================================
-- API TOKENS (Personal Access Tokens pra integração customizada)
-- =========================================================
CREATE TABLE IF NOT EXISTS public.api_tokens (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id   uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  name        text NOT NULL,
  prefix      text NOT NULL,         -- ex: "apx_a1b2" — visível na UI
  token_hash  text NOT NULL UNIQUE,  -- sha256 do token completo
  scopes      text[] NOT NULL DEFAULT '{read}'::text[],
  last_used_at timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now(),
  revoked_at  timestamptz
);

CREATE INDEX IF NOT EXISTS idx_api_tokens_doctor ON public.api_tokens(doctor_id) WHERE revoked_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_api_tokens_hash ON public.api_tokens(token_hash) WHERE revoked_at IS NULL;

ALTER TABLE public.api_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS api_tokens_doctor_select ON public.api_tokens;
CREATE POLICY api_tokens_doctor_select ON public.api_tokens
  FOR SELECT USING (
    doctor_id IN (
      SELECT d.id FROM public.doctors d
      JOIN public.profiles p ON p.id = d.profile_id
      WHERE p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS api_tokens_doctor_insert ON public.api_tokens;
CREATE POLICY api_tokens_doctor_insert ON public.api_tokens
  FOR INSERT WITH CHECK (
    doctor_id IN (
      SELECT d.id FROM public.doctors d
      JOIN public.profiles p ON p.id = d.profile_id
      WHERE p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS api_tokens_doctor_update ON public.api_tokens;
CREATE POLICY api_tokens_doctor_update ON public.api_tokens
  FOR UPDATE USING (
    doctor_id IN (
      SELECT d.id FROM public.doctors d
      JOIN public.profiles p ON p.id = d.profile_id
      WHERE p.user_id = auth.uid()
    )
  );

-- =========================================================
-- WEBHOOK SUBSCRIPTIONS (outbound)
-- =========================================================
CREATE TABLE IF NOT EXISTS public.webhook_subscriptions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id   uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  url         text NOT NULL,
  events      text[] NOT NULL DEFAULT '{}'::text[],
  secret      text NOT NULL,         -- HMAC-SHA256 signing secret
  active      boolean NOT NULL DEFAULT true,
  last_delivery_at timestamptz,
  last_delivery_status text,         -- 'success' | 'failed'
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_webhook_subs_doctor ON public.webhook_subscriptions(doctor_id);
CREATE INDEX IF NOT EXISTS idx_webhook_subs_active ON public.webhook_subscriptions(active) WHERE active = true;

ALTER TABLE public.webhook_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS webhook_subs_doctor_all ON public.webhook_subscriptions;
CREATE POLICY webhook_subs_doctor_all ON public.webhook_subscriptions
  FOR ALL USING (
    doctor_id IN (
      SELECT d.id FROM public.doctors d
      JOIN public.profiles p ON p.id = d.profile_id
      WHERE p.user_id = auth.uid()
    )
  );

-- =========================================================
-- WEBHOOK DELIVERIES (audit log)
-- =========================================================
CREATE TABLE IF NOT EXISTS public.webhook_deliveries (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id uuid NOT NULL REFERENCES public.webhook_subscriptions(id) ON DELETE CASCADE,
  event           text NOT NULL,
  payload         jsonb NOT NULL,
  status          text NOT NULL,     -- 'success' | 'failed' | 'pending'
  http_status     integer,
  attempt         integer NOT NULL DEFAULT 1,
  error           text,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_sub ON public.webhook_deliveries(subscription_id, created_at DESC);

ALTER TABLE public.webhook_deliveries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS webhook_deliveries_doctor_select ON public.webhook_deliveries;
CREATE POLICY webhook_deliveries_doctor_select ON public.webhook_deliveries
  FOR SELECT USING (
    subscription_id IN (
      SELECT s.id FROM public.webhook_subscriptions s
      JOIN public.doctors d ON d.id = s.doctor_id
      JOIN public.profiles p ON p.id = d.profile_id
      WHERE p.user_id = auth.uid()
    )
  );

-- =========================================================
-- DOCTOR_SETTINGS: novas colunas pra integrações
-- =========================================================
ALTER TABLE public.doctor_settings
  ADD COLUMN IF NOT EXISTS meta_pixel_id text,
  ADD COLUMN IF NOT EXISTS ga4_measurement_id text,
  ADD COLUMN IF NOT EXISTS tiktok_pixel_id text,
  ADD COLUMN IF NOT EXISTS ical_feed_token text UNIQUE;

-- Generate ical_feed_token pra doctors existentes
UPDATE public.doctor_settings
SET ical_feed_token = encode(gen_random_bytes(24), 'hex')
WHERE ical_feed_token IS NULL;
