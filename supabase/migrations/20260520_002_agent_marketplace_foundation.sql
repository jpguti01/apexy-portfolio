-- Marketplace Fase 2 — Loja de Agentes (Sprint 1 Foundation)
-- Spec: docs/superpowers/specs/2026-04-26-marketplace-agents-store-design.md
-- Plan: docs/superpowers/plans/2026-05-20-marketplace-fase-2-loja-agentes.md
-- 4 tabelas + RLS + seed dos 6 templates nutri.
--
-- Atenção: `agent_knowledge` (existente, RAG do Apex IA) NÃO conflita com
-- estas tabelas — escopos funcionais distintos.

-- ============================================================================
-- 1. Catálogo curado dos templates disponíveis
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.agent_templates (
  kind              text PRIMARY KEY,
  specialty         text NOT NULL,
  name              text NOT NULL,
  description       text NOT NULL,
  category          text NOT NULL CHECK (category IN ('insight','engagement','plan','reminder','analytics')),
  is_premium        boolean NOT NULL DEFAULT true,
  default_schedule  jsonb NOT NULL DEFAULT '{}'::jsonb,
  config_schema     jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at        timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 2. O que cada doctor ativou + config
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.doctor_agents (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id         uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  template_kind     text NOT NULL REFERENCES public.agent_templates(kind),
  enabled           boolean NOT NULL DEFAULT true,
  config            jsonb NOT NULL DEFAULT '{}'::jsonb,
  last_run_at       timestamptz,
  next_run_at       timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (doctor_id, template_kind)
);

CREATE INDEX IF NOT EXISTS idx_doctor_agents_next_run
  ON public.doctor_agents (next_run_at)
  WHERE enabled = true AND next_run_at IS NOT NULL;

-- ============================================================================
-- 3. Assinatura Apex Assistente (paralela ao plano Pro/Master do doctor)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.doctor_subscriptions (
  id                          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id                   uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  plan                        text NOT NULL CHECK (plan IN ('free','assistente')),
  status                      text NOT NULL DEFAULT 'active'
                              CHECK (status IN ('active','past_due','canceled','trialing')),
  abacatepay_subscription_id  text,
  current_period_end          timestamptz,
  canceled_at                 timestamptz,
  created_at                  timestamptz NOT NULL DEFAULT now(),
  updated_at                  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (doctor_id, plan)
);

-- ============================================================================
-- 4. Log auditável de execuções (INSERT-only de facto, RLS read-only pra doctor)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.agent_runs (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_agent_id   uuid NOT NULL REFERENCES public.doctor_agents(id) ON DELETE CASCADE,
  started_at        timestamptz NOT NULL DEFAULT now(),
  finished_at       timestamptz,
  status            text NOT NULL CHECK (status IN ('running','success','failed','skipped')),
  output_json       jsonb,
  error_message     text,
  llm_tokens_input  integer,
  llm_tokens_output integer,
  llm_cost_usd      numeric(10,6),
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_agent_runs_doctor_agent
  ON public.agent_runs (doctor_agent_id, started_at DESC);

-- ============================================================================
-- RLS
-- ============================================================================
ALTER TABLE public.agent_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "agent_templates_public_read" ON public.agent_templates;
CREATE POLICY "agent_templates_public_read" ON public.agent_templates
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "doctor_agents_select_own" ON public.doctor_agents;
CREATE POLICY "doctor_agents_select_own" ON public.doctor_agents
  FOR SELECT USING (doctor_id IN (
    SELECT id FROM public.doctors WHERE profile_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  ));

DROP POLICY IF EXISTS "doctor_agents_upsert_own" ON public.doctor_agents;
CREATE POLICY "doctor_agents_upsert_own" ON public.doctor_agents
  FOR ALL USING (doctor_id IN (
    SELECT id FROM public.doctors WHERE profile_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  )) WITH CHECK (doctor_id IN (
    SELECT id FROM public.doctors WHERE profile_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  ));

DROP POLICY IF EXISTS "doctor_subscriptions_select_own" ON public.doctor_subscriptions;
CREATE POLICY "doctor_subscriptions_select_own" ON public.doctor_subscriptions
  FOR SELECT USING (doctor_id IN (
    SELECT id FROM public.doctors WHERE profile_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  ));

DROP POLICY IF EXISTS "agent_runs_select_own" ON public.agent_runs;
CREATE POLICY "agent_runs_select_own" ON public.agent_runs
  FOR SELECT USING (doctor_agent_id IN (
    SELECT id FROM public.doctor_agents WHERE doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
  ));

-- ============================================================================
-- Seed: 6 templates nutri
-- ============================================================================
INSERT INTO public.agent_templates (kind, specialty, name, description, category, is_premium, default_schedule) VALUES
('resumo_manha', 'nutricionista', 'Resumo da Manhã',
 'Toda manhã às 7h, panorama dos atendimentos do dia + check-ins novos da noite anterior.',
 'insight', false, '{"type":"daily","time":"07:00","days":[1,2,3,4,5]}'::jsonb),

('lembrete_retorno', 'nutricionista', 'Lembrete de Retorno',
 'Pacientes com retorno vencendo nos próximos 7 dias recebem aviso.',
 'reminder', false, '{"type":"daily","time":"08:00","days":[1,2,3,4,5]}'::jsonb),

('cobranca_educada', 'nutricionista', 'Cobrança Educada',
 'Pacientes com pagamento vencido recebem rascunho de mensagem ajustada por tom (formal/casual). Você aprova antes de enviar.',
 'engagement', true, '{"type":"daily","time":"10:00","days":[1,2,3,4,5]}'::jsonb),

('reengajamento', 'nutricionista', 'Reengajamento',
 'Pacientes sem check-in há 14+ dias recebem rascunho de mensagem de retorno. Você aprova.',
 'engagement', true, '{"type":"weekly","time":"09:00","days":[1]}'::jsonb),

('rascunho_plano', 'nutricionista', 'Rascunho de Plano',
 'Gera rascunho de plano alimentar baseado no histórico do paciente. Você revisa no Apex Clínico antes de enviar.',
 'plan', true, '{"type":"on_demand"}'::jsonb),

('analise_adesao', 'nutricionista', 'Análise de Adesão',
 'Relatório semanal de quem está aderindo ao plano e quem não está. Direcionamento pra próxima sessão.',
 'analytics', true, '{"type":"weekly","time":"08:00","days":[1]}'::jsonb)
ON CONFLICT (kind) DO NOTHING;

-- ============================================================================
-- Trigger: updated_at automático
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_doctor_agents_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_doctor_agents_updated_at ON public.doctor_agents;
CREATE TRIGGER trg_doctor_agents_updated_at
  BEFORE UPDATE ON public.doctor_agents
  FOR EACH ROW EXECUTE FUNCTION public.set_doctor_agents_updated_at();

DROP TRIGGER IF EXISTS trg_doctor_subscriptions_updated_at ON public.doctor_subscriptions;
CREATE TRIGGER trg_doctor_subscriptions_updated_at
  BEFORE UPDATE ON public.doctor_subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_doctor_agents_updated_at();

COMMENT ON TABLE public.agent_templates IS
  'Marketplace Fase 2 — catálogo curado de agentes proativos por especialidade. Fonte de verdade do que existe.';
COMMENT ON TABLE public.doctor_agents IS
  'Marketplace Fase 2 — agentes ativados por doctor + config. UPSERT por (doctor_id, template_kind).';
COMMENT ON TABLE public.doctor_subscriptions IS
  'Marketplace Fase 2 — assinatura "Apex Assistente" paralela ao plano Pro/Master. AbacatePay recurring.';
COMMENT ON TABLE public.agent_runs IS
  'Marketplace Fase 2 — log auditável de execuções. INSERT-only de facto (sem UPDATE/DELETE).';
