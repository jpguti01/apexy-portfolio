-- ============================================================================
-- Food Auditor Agent
-- ============================================================================
-- Tabelas pra suportar o agente IA de auditoria de food_library:
--  1. taco_reference   — ground truth (TACO 4ª ed UNICAMP, ~597 alimentos BR)
--  2. food_audit_suggestions — histórico de sugestões IA (apply/reject trail)
--
-- O agente roda em /api/cron/food-audit-agent (02:00 UTC, 50 itens/noite) e
-- popula food_audit_suggestions. UI /alimentos/revisao mostra sugestões com
-- diff e botões aplicar/rejeitar. Macros NUNCA são auto-aplicados.
--
-- Spec: docs/superpowers/specs/2026-05-22-food-auditor-agent-design.md
-- ============================================================================

-- pg_trgm já está habilitado em migrations anteriores; idempotência defensiva.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ---------------------------------------------------------------------------
-- 1. taco_reference — referência canônica de composição nutricional BR
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.taco_reference (
  id serial PRIMARY KEY,
  taco_id text UNIQUE,
  name_pt text NOT NULL,
  name_normalized text NOT NULL,
  category text,
  kcal_per_100g numeric NOT NULL,
  protein_g_per_100g numeric NOT NULL,
  fat_g_per_100g numeric NOT NULL,
  carbs_g_per_100g numeric NOT NULL,
  fiber_g_per_100g numeric,
  sodium_mg_per_100g numeric,
  source text NOT NULL DEFAULT 'TACO',
  source_version text,
  source_url text,
  created_at timestamptz DEFAULT now(),

  CONSTRAINT taco_reference_macros_nonneg CHECK (
    kcal_per_100g >= 0 AND protein_g_per_100g >= 0 AND
    fat_g_per_100g >= 0 AND carbs_g_per_100g >= 0
  )
);

CREATE INDEX IF NOT EXISTS taco_reference_name_trgm_idx
  ON public.taco_reference USING gin (name_normalized gin_trgm_ops);

CREATE INDEX IF NOT EXISTS taco_reference_category_idx
  ON public.taco_reference (category);

COMMENT ON TABLE public.taco_reference IS
  'Gold standard de composição nutricional brasileira (TACO 4ª ed + TBCA). Usado pelo Food Auditor Agent pra cross-reference. Read-only via service_role.';

-- ---------------------------------------------------------------------------
-- 2. food_audit_suggestions — histórico das auditorias IA
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.food_audit_suggestions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  food_id uuid NOT NULL REFERENCES public.food_library(id) ON DELETE CASCADE,
  reviewed_at timestamptz DEFAULT now(),
  reviewer_model text NOT NULL,

  name_ok boolean NOT NULL,
  suggested_name text,
  macros_assessment text NOT NULL,
  suggested_macros jsonb,

  confidence numeric NOT NULL,
  reasoning text,
  sources jsonb,

  applied boolean DEFAULT false,
  applied_at timestamptz,
  applied_by uuid REFERENCES public.profiles(id),
  rejected boolean DEFAULT false,
  rejected_at timestamptz,
  rejected_by uuid REFERENCES public.profiles(id),
  rejected_reason text,

  created_at timestamptz DEFAULT now(),

  CONSTRAINT food_audit_macros_assessment_valid CHECK (
    macros_assessment IN ('consistent', 'minor_drift', 'major_drift', 'implausible')
  ),
  CONSTRAINT food_audit_confidence_range CHECK (confidence >= 0 AND confidence <= 1),
  CONSTRAINT food_audit_apply_or_reject_not_both CHECK (NOT (applied AND rejected))
);

CREATE INDEX IF NOT EXISTS food_audit_suggestions_food_idx
  ON public.food_audit_suggestions (food_id, created_at DESC);

CREATE INDEX IF NOT EXISTS food_audit_suggestions_pending_idx
  ON public.food_audit_suggestions (food_id)
  WHERE applied = false AND rejected = false;

CREATE INDEX IF NOT EXISTS food_audit_suggestions_review_queue_idx
  ON public.food_audit_suggestions (created_at DESC)
  WHERE applied = false AND rejected = false;

COMMENT ON TABLE public.food_audit_suggestions IS
  'Sugestões geradas pelo Food Auditor Agent (Claude Sonnet 4.6). Apply/reject trail. Macros nunca aplicados automaticamente.';

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
ALTER TABLE public.taco_reference ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_audit_suggestions ENABLE ROW LEVEL SECURITY;

-- taco_reference: read pra qualquer authenticated, write só service_role
DROP POLICY IF EXISTS taco_reference_read ON public.taco_reference;
CREATE POLICY taco_reference_read
  ON public.taco_reference
  FOR SELECT
  TO authenticated
  USING (true);

-- food_audit_suggestions: read/write só admin
DROP POLICY IF EXISTS food_audit_suggestions_admin_all ON public.food_audit_suggestions;
CREATE POLICY food_audit_suggestions_admin_all
  ON public.food_audit_suggestions
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid() AND p.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid() AND p.role = 'admin'
    )
  );

-- ---------------------------------------------------------------------------
-- RPC: trigram search em taco_reference
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.taco_reference_search(
  p_query text,
  p_limit integer DEFAULT 9
)
RETURNS TABLE (
  taco_id text,
  name_pt text,
  name_normalized text,
  category text,
  kcal_per_100g numeric,
  protein_g_per_100g numeric,
  fat_g_per_100g numeric,
  carbs_g_per_100g numeric,
  fiber_g_per_100g numeric,
  sodium_mg_per_100g numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT t.taco_id, t.name_pt, t.name_normalized, t.category,
         t.kcal_per_100g, t.protein_g_per_100g, t.fat_g_per_100g, t.carbs_g_per_100g,
         t.fiber_g_per_100g, t.sodium_mg_per_100g
  FROM public.taco_reference t
  WHERE similarity(t.name_normalized, p_query) > 0.2
  ORDER BY similarity(t.name_normalized, p_query) DESC
  LIMIT p_limit;
$$;

GRANT EXECUTE ON FUNCTION public.taco_reference_search(text, integer) TO authenticated;

-- ---------------------------------------------------------------------------
-- Util: pending suggestions count helper (pra UI badge)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.food_audit_pending_count()
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)::integer
  FROM public.food_audit_suggestions
  WHERE applied = false AND rejected = false;
$$;

GRANT EXECUTE ON FUNCTION public.food_audit_pending_count() TO authenticated;
