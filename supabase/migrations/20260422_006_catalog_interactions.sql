-- ============================================================
-- MIGRATION 006 — Catalog interactions + utility score
-- ============================================================

CREATE TABLE IF NOT EXISTS public.content_interactions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content_id  UUID NOT NULL REFERENCES public.content_items(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL CHECK (kind IN ('like','save','add_to_plan','share_external','view','report')),
  metadata    JSONB,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_content_user_like
  ON public.content_interactions(user_id, content_id) WHERE kind = 'like';
CREATE UNIQUE INDEX IF NOT EXISTS ux_content_user_save
  ON public.content_interactions(user_id, content_id) WHERE kind = 'save';
CREATE INDEX IF NOT EXISTS idx_content_interactions_content
  ON public.content_interactions(content_id, kind);
CREATE INDEX IF NOT EXISTS idx_content_interactions_user_created
  ON public.content_interactions(user_id, created_at DESC);

-- Utility score (Fase 3 dispara — tabela já fica criada)
CREATE TABLE IF NOT EXISTS public.content_utility_responses (
  id                             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                        UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content_id                     UUID NOT NULL REFERENCES public.content_items(id) ON DELETE CASCADE,
  add_to_plan_interaction_id     UUID REFERENCES public.content_interactions(id),
  response                       TEXT NOT NULL CHECK (response IN ('funcionou','mais_ou_menos','nao_funcionou')),
  created_at                     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, content_id)
);
