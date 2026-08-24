-- ============================================================
-- MIGRATION 20260426_003 — Integração Junction (ex-Vital)
-- Wearables (Apple Health, Google Fit, Garmin, Oura, Whoop, ...)
--
-- 1. Estende daily_checkins.source pra aceitar wearables.
-- 2. Adiciona patients.junction_user_id (mapeamento 1:1 paciente <-> Junction user).
-- 3. Cria webhook_events (idempotência + log de auditoria pra todos webhooks).
-- ============================================================

-- 1) Source de daily_checkins ----------------------------------------------
-- Original: check (source in ('app', 'whatsapp'))
ALTER TABLE public.daily_checkins
  DROP CONSTRAINT IF EXISTS daily_checkins_source_check;

ALTER TABLE public.daily_checkins
  ADD CONSTRAINT daily_checkins_source_check
  CHECK (source IN ('app', 'whatsapp', 'apple_health', 'google_fit', 'wearable'));
-- 'wearable' = qualquer source do Junction que não seja Apple/Google (Garmin, Oura, Whoop, etc.).
-- O provider específico fica preservado em webhook_events.payload pra analytics.

-- 2) Mapeamento paciente <-> Junction --------------------------------------
ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS junction_user_id TEXT UNIQUE;

CREATE INDEX IF NOT EXISTS idx_patients_junction_user_id
  ON public.patients(junction_user_id)
  WHERE junction_user_id IS NOT NULL;

-- 3) Webhook events (genérico — serve pra Junction, Asaas, etc.) -----------
CREATE TABLE IF NOT EXISTS public.webhook_events (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider      TEXT NOT NULL,
  event_id      TEXT NOT NULL,
  event_type    TEXT NOT NULL,
  user_id       TEXT,                   -- ID externo do provedor (ex.: Junction user_id)
  patient_id    UUID REFERENCES public.patients(id) ON DELETE SET NULL,
  payload       JSONB NOT NULL,
  status        TEXT NOT NULL CHECK (status IN ('received','processed','skipped','error')),
  error         TEXT,
  received_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at  TIMESTAMPTZ,
  UNIQUE (provider, event_id)
);

CREATE INDEX IF NOT EXISTS idx_webhook_events_provider_status
  ON public.webhook_events(provider, status, received_at DESC);

CREATE INDEX IF NOT EXISTS idx_webhook_events_patient
  ON public.webhook_events(patient_id, received_at DESC)
  WHERE patient_id IS NOT NULL;

-- RLS: tabela só é tocada pelo backend (service_role bypassa).
-- Sem policies = nenhuma sessão anon/authenticated pode ler.
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE public.webhook_events IS
  'Log canônico de webhooks de provedores externos (Junction, Asaas, etc.). UNIQUE(provider, event_id) garante idempotência.';
COMMENT ON COLUMN public.webhook_events.status IS
  'received = recebido, em processamento; processed = sucesso; skipped = ignorado intencionalmente (evento desconhecido, sem mapeamento); error = falha.';
COMMENT ON COLUMN public.patients.junction_user_id IS
  'ID do paciente no Junction (ex-Vital). Preenchido quando o paciente conecta um wearable pelo app móvel.';
