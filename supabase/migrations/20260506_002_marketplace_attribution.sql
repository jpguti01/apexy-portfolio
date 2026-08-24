-- supabase/migrations/20260506_002_marketplace_attribution.sql
-- ============================================================
-- MIGRATION 002 — Marketplace M1: atribuição last-touch + tracking
-- Aditiva. Idempotente.
-- Renumerada de _001 pra _002 pra evitar colisão com
-- 20260506_001_apex_multidomain_foundation.sql.
-- ============================================================

-- Atribuição last-touch: liga post a appointment.
-- FK polimórfica (kind+id) sem FK física: aceitamos integridade fraca em troca
-- de flexibilidade. É métrica de divulgação, não financeiro.

ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS attributed_content_kind TEXT
    CHECK (attributed_content_kind IS NULL
           OR attributed_content_kind IN ('blog','portfolio','recipe','workout','lesson','short','profile')),
  ADD COLUMN IF NOT EXISTS attributed_content_id UUID,
  ADD COLUMN IF NOT EXISTS attributed_source TEXT
    CHECK (attributed_source IS NULL
           OR attributed_source IN ('cookie','utm','manual'));

CREATE INDEX IF NOT EXISTS idx_appointments_attributed_content
  ON public.appointments(attributed_content_kind, attributed_content_id)
  WHERE attributed_content_id IS NOT NULL;

-- Tracking de visualizações.
CREATE TABLE IF NOT EXISTS public.marketplace_post_views (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_kind    TEXT NOT NULL CHECK (content_kind IN ('blog','portfolio','recipe','workout','lesson','short','profile')),
  content_id      UUID NOT NULL,
  doctor_id       UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  viewer_session  TEXT NOT NULL,
  viewer_profile  UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  utm_source      TEXT,
  utm_medium      TEXT,
  utm_campaign    TEXT,
  viewed_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Constraint de length adicionado fora do CREATE pra ser idempotente
-- (aceita que tabela já exista sem o CHECK).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'mpv_viewer_session_length_check'
  ) THEN
    ALTER TABLE public.marketplace_post_views
      ADD CONSTRAINT mpv_viewer_session_length_check
      CHECK (length(viewer_session) BETWEEN 8 AND 128);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_mpv_post
  ON public.marketplace_post_views(content_kind, content_id);
CREATE INDEX IF NOT EXISTS idx_mpv_doctor_recent
  ON public.marketplace_post_views(doctor_id, viewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_mpv_session
  ON public.marketplace_post_views(viewer_session, viewed_at DESC);

-- RLS deny-all interim. Migration 003 (marketplace_rls) adiciona as policies de
-- INSERT (anon+authenticated) e SELECT (doctor dono).
ALTER TABLE public.marketplace_post_views ENABLE ROW LEVEL SECURITY;

-- Performance: leitura de catálogo expert.
CREATE INDEX IF NOT EXISTS idx_content_items_expert_recent
  ON public.content_items(published_at DESC)
  WHERE faixa = 'expert' AND status = 'published';
