-- supabase/migrations/20260424_001_plan_templates.sql

CREATE TABLE IF NOT EXISTS public.plan_templates (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind            TEXT NOT NULL CHECK (kind IN ('nutrition','workout')),
  signature_hash  TEXT NOT NULL,
  signature_data  JSONB NOT NULL,
  payload         JSONB NOT NULL,
  ai_model        TEXT,
  ai_prompt_ver   TEXT NOT NULL,
  usage_count     INT NOT NULL DEFAULT 1,
  is_blacklisted  BOOLEAN NOT NULL DEFAULT false,
  last_used_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (kind, ai_prompt_ver, signature_hash)
);

CREATE INDEX IF NOT EXISTS idx_plan_templates_lookup
  ON public.plan_templates(kind, ai_prompt_ver, signature_hash)
  WHERE is_blacklisted = false;

ALTER TABLE public.plan_templates ENABLE ROW LEVEL SECURITY;

-- Pacientes/doctors nao acessam direto. Service role usa para lookup/insert.
-- Admin pode ver para debug.
CREATE POLICY "plan_templates_admin_select" ON public.plan_templates
  FOR SELECT USING (public.get_my_role() = 'admin');
