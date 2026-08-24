-- A2.4: rate limit no /api/me/export — LGPD direito à portabilidade
-- não pode ser usado pra DoS. Limita 1 export por usuário a cada 24h.

CREATE TABLE IF NOT EXISTS public.me_export_log (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS me_export_log_user_recent_idx
  ON public.me_export_log (user_id, created_at DESC);

-- RLS bloqueado (só service role acessa)
ALTER TABLE public.me_export_log ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE public.me_export_log IS
  'Audit + rate limit do endpoint /api/me/export (LGPD art. 18, V).';
