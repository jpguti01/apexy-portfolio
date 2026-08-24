-- ============================================================
-- MIGRATION — clinico_widget_sessions + clinico_widget_messages
-- Aditivo: tabelas novas, sem ALTER em existentes
-- ============================================================

CREATE TABLE IF NOT EXISTS public.clinico_widget_sessions (
  id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chatwoot_conversation_id    INTEGER NOT NULL UNIQUE,
  patient_id                  UUID REFERENCES public.patients(id) ON DELETE SET NULL,
  agent_email                 TEXT NOT NULL,
  agent_role                  TEXT NOT NULL CHECK (agent_role IN ('doctor','admin')),
  created_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_active_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_clinico_widget_sessions_patient
  ON public.clinico_widget_sessions(patient_id);

CREATE INDEX IF NOT EXISTS idx_clinico_widget_sessions_email
  ON public.clinico_widget_sessions(agent_email);

CREATE TABLE IF NOT EXISTS public.clinico_widget_messages (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id  UUID NOT NULL REFERENCES public.clinico_widget_sessions(id) ON DELETE CASCADE,
  role        TEXT NOT NULL CHECK (role IN ('user','assistant','tool_use','tool_result')),
  content     JSONB NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_clinico_widget_messages_session
  ON public.clinico_widget_messages(session_id, created_at);

-- ============================================================
-- RLS
-- ============================================================
ALTER TABLE public.clinico_widget_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinico_widget_messages ENABLE ROW LEVEL SECURITY;

-- SELECT sessions: admin vê tudo; doctor vê só sessões do próprio email
CREATE POLICY "clinico_widget_sessions_select" ON public.clinico_widget_sessions
  FOR SELECT USING (
    public.get_my_role() = 'admin'
    OR agent_email = (auth.jwt() ->> 'email')
  );

-- SELECT messages: encadeia na policy de sessions
CREATE POLICY "clinico_widget_messages_select" ON public.clinico_widget_messages
  FOR SELECT USING (
    session_id IN (SELECT id FROM public.clinico_widget_sessions)
  );

-- INSERT/UPDATE/DELETE: bloqueado pra clientes anon/authenticated.
-- Server usa service_role (admin client) que ignora RLS.
