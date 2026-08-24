-- B1.3 + A3.3 do review — observabilidade financeira:
--
-- 1. admin_alerts: eventos que exigem ação manual de admin (refund/dispute
--    de subscription, falha de hard-delete LGPD, etc). Antes só logávamos
--    com console.error, que é volátil no Vercel Functions.
--
-- 2. webhook_audit_log: rastreio fiscal de todo webhook AbacatePay recebido
--    (status, signature ok, event, payload hash) — útil em auditoria
--    contábil e debugging de re-entregas duplicadas.

CREATE TABLE IF NOT EXISTS public.admin_alerts (
  id BIGSERIAL PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN (
    'subscription_refund',
    'subscription_dispute',
    'webhook_signature_invalid',
    'lgpd_delete_failed',
    'tier_inconsistency',
    'other'
  )),
  severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'critical')) DEFAULT 'warning',
  message TEXT NOT NULL,
  payload JSONB,
  dismissed_at TIMESTAMPTZ,
  dismissed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_alerts_undismissed_idx
  ON public.admin_alerts (created_at DESC)
  WHERE dismissed_at IS NULL;

CREATE INDEX IF NOT EXISTS admin_alerts_kind_idx
  ON public.admin_alerts (kind, created_at DESC);

ALTER TABLE public.admin_alerts ENABLE ROW LEVEL SECURITY;

-- Apenas admin lê e dismissa
CREATE POLICY "admin_alerts_admin_select"
  ON public.admin_alerts
  FOR SELECT
  USING (public.get_my_role() = 'admin');

CREATE POLICY "admin_alerts_admin_update"
  ON public.admin_alerts
  FOR UPDATE
  USING (public.get_my_role() = 'admin');

-- Service role insere (webhook + cron) — sem policy = bloqueia anon/auth.

COMMENT ON TABLE public.admin_alerts IS
  'Alertas que exigem ação manual de admin. Inseridos via service role pelo webhook AbacatePay e crons. UI em /admin/alerts (futuro).';

-- ============================================================
-- webhook_audit_log
-- ============================================================
CREATE TABLE IF NOT EXISTS public.webhook_audit_log (
  id BIGSERIAL PRIMARY KEY,
  provider TEXT NOT NULL CHECK (provider IN ('abacatepay', 'junction', 'evolution', 'other')),
  event TEXT NOT NULL,
  charge_id TEXT,
  external_id TEXT,
  signature_ok BOOLEAN NOT NULL DEFAULT false,
  payload_hash TEXT,
  status_code INT,
  response_summary TEXT,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS webhook_audit_log_provider_received_idx
  ON public.webhook_audit_log (provider, received_at DESC);

CREATE INDEX IF NOT EXISTS webhook_audit_log_external_id_idx
  ON public.webhook_audit_log (external_id)
  WHERE external_id IS NOT NULL;

ALTER TABLE public.webhook_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "webhook_audit_log_admin_select"
  ON public.webhook_audit_log
  FOR SELECT
  USING (public.get_my_role() = 'admin');

-- Service role insere — sem policy de INSERT.

COMMENT ON TABLE public.webhook_audit_log IS
  'Audit fiscal/debug de webhooks recebidos. Insert best-effort pelo handler — falha aqui não bloqueia processamento do webhook.';
