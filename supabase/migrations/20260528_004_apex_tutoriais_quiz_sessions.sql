-- ============================================================
-- Apex Tutoriais — Quiz Sessions (security fix)
-- Substitui base64 client-trust pattern por session UUID server-side.
-- Cliente nunca vê correctIndex/rationale antes do /submit.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.tutorial_quiz_sessions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tutorial_id       UUID NOT NULL REFERENCES public.tutorials(id) ON DELETE CASCADE,
  user_profile_id   UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  questions_json    JSONB NOT NULL, -- inclui correctIndex + rationale, server-only
  model_used        TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at        TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '15 minutes'),
  submitted_at      TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_quiz_sessions_user_tutorial
  ON public.tutorial_quiz_sessions(user_profile_id, tutorial_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_quiz_sessions_expires
  ON public.tutorial_quiz_sessions(expires_at)
  WHERE submitted_at IS NULL;

-- RLS ativado SEM policies — bloqueia leitura/escrita do client.
-- /generate e /submit usam service_role (createAdminClient) pra acesso.
ALTER TABLE public.tutorial_quiz_sessions ENABLE ROW LEVEL SECURITY;
