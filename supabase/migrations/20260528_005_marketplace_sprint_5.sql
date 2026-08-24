-- ============================================================
-- Marketplace Fase 2 — Sprint 5
-- Agentes premium + Inbox aprovação humana + Scheduler diferenciado
-- ============================================================

-- 1. agent_approvals — fila de items que aguardam aprovação do doctor
--    (rascunhos de mensagem cobrança, reengajamento, plano alimentar, etc)
CREATE TABLE IF NOT EXISTS public.agent_approvals (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_run_id        uuid NOT NULL REFERENCES public.agent_runs(id) ON DELETE CASCADE,
  doctor_id           uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  patient_id          uuid REFERENCES public.patients(id) ON DELETE SET NULL,
  template_kind       text NOT NULL REFERENCES public.agent_templates(kind),
  kind                text NOT NULL CHECK (kind IN ('whatsapp_message', 'plan_draft', 'report')),
  -- Conteúdo proposto pelo agente IA (markdown ou JSON)
  draft_text          text,
  draft_json          jsonb,
  -- Contexto pra o doctor decidir
  context_summary     text,
  -- Status do flow
  status              text NOT NULL DEFAULT 'pending'
                      CHECK (status IN ('pending', 'approved', 'edited', 'rejected', 'sent', 'failed')),
  reviewed_at         timestamptz,
  edited_text         text,     -- doctor pode editar antes de aprovar
  reject_reason       text,
  sent_at             timestamptz,
  send_error          text,
  expires_at          timestamptz NOT NULL DEFAULT (now() + INTERVAL '7 days'),
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_agent_approvals_doctor_pending
  ON public.agent_approvals(doctor_id, status, created_at DESC)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_agent_approvals_expires
  ON public.agent_approvals(expires_at)
  WHERE status = 'pending';

ALTER TABLE public.agent_approvals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "agent_approvals_select_own" ON public.agent_approvals;
CREATE POLICY "agent_approvals_select_own" ON public.agent_approvals
  FOR SELECT USING (doctor_id IN (
    SELECT id FROM public.doctors WHERE profile_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  ));

DROP POLICY IF EXISTS "agent_approvals_update_own" ON public.agent_approvals;
CREATE POLICY "agent_approvals_update_own" ON public.agent_approvals
  FOR UPDATE USING (doctor_id IN (
    SELECT id FROM public.doctors WHERE profile_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  )) WITH CHECK (doctor_id IN (
    SELECT id FROM public.doctors WHERE profile_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  ));

DROP POLICY IF EXISTS "agent_approvals_admin_select" ON public.agent_approvals;
CREATE POLICY "agent_approvals_admin_select" ON public.agent_approvals
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin'
  ));

-- 2. Trigger updated_at
DROP TRIGGER IF EXISTS trg_agent_approvals_updated_at ON public.agent_approvals;
CREATE TRIGGER trg_agent_approvals_updated_at
  BEFORE UPDATE ON public.agent_approvals
  FOR EACH ROW EXECUTE FUNCTION public.set_doctor_agents_updated_at();

-- 3. agent_runs ganha referência opcional a approvals (denormaliza pra UI)
ALTER TABLE public.agent_runs
  ADD COLUMN IF NOT EXISTS approvals_created INT NOT NULL DEFAULT 0;

COMMENT ON TABLE public.agent_approvals IS
  'Marketplace Fase 2 Sprint 5 — fila de rascunhos gerados por agentes premium aguardando aprovação humana do doctor. TTL 7 dias.';
