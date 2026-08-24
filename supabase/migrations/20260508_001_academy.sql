-- ============================================================
-- Academy — biblioteca de tutoriais em vídeo (Plan B)
-- Bunny Stream hosting + pgvector embeddings + Apex IA buscar_tutorial
-- ============================================================
-- pgvector já habilitado em 20260430_012_agent_knowledge_scaffold.sql
-- (mantido idempotente por segurança caso seja rodado isolado)
CREATE EXTENSION IF NOT EXISTS vector;

-- ============================================================
-- 1. tutorials — vídeos longos e quick tips
-- ============================================================
CREATE TABLE IF NOT EXISTS public.tutorials (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug                  TEXT NOT NULL UNIQUE,
  title                 TEXT NOT NULL,
  description           TEXT,
  kind                  TEXT NOT NULL
                        CHECK (kind IN ('long_form','quick_tip')),
  audience              TEXT NOT NULL
                        CHECK (audience IN ('patient','doctor','both')),
  keywords              TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  route_match           TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  is_essential          BOOLEAN NOT NULL DEFAULT FALSE,
  bunny_video_id        TEXT NOT NULL,
  bunny_thumbnail_url   TEXT,
  duration_sec          INTEGER NOT NULL CHECK (duration_sec >= 0),
  embedding             vector(1536),
  published_at          TIMESTAMPTZ,
  archived_at           TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tutorials_keywords
  ON public.tutorials USING GIN (keywords);
CREATE INDEX IF NOT EXISTS idx_tutorials_route_match
  ON public.tutorials USING GIN (route_match);
CREATE INDEX IF NOT EXISTS idx_tutorials_embedding
  ON public.tutorials USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);
CREATE INDEX IF NOT EXISTS idx_tutorials_essential
  ON public.tutorials(audience, published_at DESC)
  WHERE is_essential = TRUE AND published_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tutorials_audience_published
  ON public.tutorials(audience, published_at DESC)
  WHERE published_at IS NOT NULL AND archived_at IS NULL;

-- ============================================================
-- 2. tutorial_chapters — capítulos com timestamps
-- ============================================================
CREATE TABLE IF NOT EXISTS public.tutorial_chapters (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tutorial_id   UUID NOT NULL REFERENCES public.tutorials(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  slug          TEXT NOT NULL,
  start_sec     INTEGER NOT NULL CHECK (start_sec >= 0),
  end_sec       INTEGER NOT NULL,
  position      INTEGER NOT NULL CHECK (position >= 0),
  embedding     vector(1536),
  CONSTRAINT tutorial_chapters_end_after_start CHECK (end_sec > start_sec),
  CONSTRAINT tutorial_chapters_slug_unique UNIQUE (tutorial_id, slug),
  CONSTRAINT tutorial_chapters_position_unique UNIQUE (tutorial_id, position)
);

CREATE INDEX IF NOT EXISTS idx_tutorial_chapters_embedding
  ON public.tutorial_chapters USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 50);
CREATE INDEX IF NOT EXISTS idx_tutorial_chapters_tutorial
  ON public.tutorial_chapters(tutorial_id, position);

-- ============================================================
-- 3. tutorial_views — histórico de visualizações por usuário
-- ============================================================
CREATE TABLE IF NOT EXISTS public.tutorial_views (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_profile_id   UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tutorial_id       UUID NOT NULL REFERENCES public.tutorials(id) ON DELETE CASCADE,
  max_pct_watched   NUMERIC NOT NULL DEFAULT 0
                    CHECK (max_pct_watched >= 0 AND max_pct_watched <= 100),
  completed_at      TIMESTAMPTZ,
  last_watched_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  source            TEXT NOT NULL
                    CHECK (source IN ('bunny_webhook','client_progress')),
  CONSTRAINT tutorial_views_user_tutorial_unique UNIQUE (user_profile_id, tutorial_id)
);

CREATE INDEX IF NOT EXISTS idx_tutorial_views_completed
  ON public.tutorial_views(user_profile_id, completed_at DESC)
  WHERE completed_at IS NOT NULL;

-- ============================================================
-- RLS — tutorials
-- ============================================================
ALTER TABLE public.tutorials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "tutorials_authenticated_select" ON public.tutorials;
CREATE POLICY "tutorials_authenticated_select"
  ON public.tutorials FOR SELECT TO authenticated
  USING (published_at IS NOT NULL AND archived_at IS NULL);

DROP POLICY IF EXISTS "tutorials_admin_select_all" ON public.tutorials;
CREATE POLICY "tutorials_admin_select_all"
  ON public.tutorials FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

DROP POLICY IF EXISTS "tutorials_admin_insert" ON public.tutorials;
CREATE POLICY "tutorials_admin_insert"
  ON public.tutorials FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

DROP POLICY IF EXISTS "tutorials_admin_update" ON public.tutorials;
CREATE POLICY "tutorials_admin_update"
  ON public.tutorials FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

DROP POLICY IF EXISTS "tutorials_admin_delete" ON public.tutorials;
CREATE POLICY "tutorials_admin_delete"
  ON public.tutorials FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

-- ============================================================
-- RLS — tutorial_chapters (espelha tutorials)
-- ============================================================
ALTER TABLE public.tutorial_chapters ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "tutorial_chapters_authenticated_select" ON public.tutorial_chapters;
CREATE POLICY "tutorial_chapters_authenticated_select"
  ON public.tutorial_chapters FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.tutorials t
    WHERE t.id = tutorial_chapters.tutorial_id
      AND t.published_at IS NOT NULL
      AND t.archived_at IS NULL
  ));

DROP POLICY IF EXISTS "tutorial_chapters_admin_select_all" ON public.tutorial_chapters;
CREATE POLICY "tutorial_chapters_admin_select_all"
  ON public.tutorial_chapters FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

DROP POLICY IF EXISTS "tutorial_chapters_admin_insert" ON public.tutorial_chapters;
CREATE POLICY "tutorial_chapters_admin_insert"
  ON public.tutorial_chapters FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

DROP POLICY IF EXISTS "tutorial_chapters_admin_update" ON public.tutorial_chapters;
CREATE POLICY "tutorial_chapters_admin_update"
  ON public.tutorial_chapters FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

DROP POLICY IF EXISTS "tutorial_chapters_admin_delete" ON public.tutorial_chapters;
CREATE POLICY "tutorial_chapters_admin_delete"
  ON public.tutorial_chapters FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

-- ============================================================
-- RLS — tutorial_views (apenas dono)
-- ============================================================
ALTER TABLE public.tutorial_views ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "tutorial_views_owner_select" ON public.tutorial_views;
CREATE POLICY "tutorial_views_owner_select"
  ON public.tutorial_views FOR SELECT TO authenticated
  USING (user_profile_id IN (
    SELECT id FROM public.profiles WHERE user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "tutorial_views_owner_insert" ON public.tutorial_views;
CREATE POLICY "tutorial_views_owner_insert"
  ON public.tutorial_views FOR INSERT TO authenticated
  WITH CHECK (user_profile_id IN (
    SELECT id FROM public.profiles WHERE user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "tutorial_views_owner_update" ON public.tutorial_views;
CREATE POLICY "tutorial_views_owner_update"
  ON public.tutorial_views FOR UPDATE TO authenticated
  USING (user_profile_id IN (
    SELECT id FROM public.profiles WHERE user_id = auth.uid()
  ))
  WITH CHECK (user_profile_id IN (
    SELECT id FROM public.profiles WHERE user_id = auth.uid()
  ));
