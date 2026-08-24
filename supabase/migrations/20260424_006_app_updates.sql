-- ============================================================
-- MIGRATION — app_updates (pop-up de novidades)
-- Aditivo: tabela nova + coluna em profiles
-- ============================================================

CREATE TABLE IF NOT EXISTS public.app_updates (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title          TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 120),
  body           TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 2000),
  badge          TEXT CHECK (badge IS NULL OR length(badge) <= 24),
  cta_label      TEXT CHECK (cta_label IS NULL OR length(cta_label) <= 40),
  cta_href       TEXT CHECK (cta_href IS NULL OR length(cta_href) <= 200),
  audience       TEXT NOT NULL DEFAULT 'patient'
                   CHECK (audience IN ('patient','doctor','all')),
  active         BOOLEAN NOT NULL DEFAULT true,
  published_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_app_updates_active_published
  ON public.app_updates(active, published_at DESC);

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS last_seen_update_at TIMESTAMPTZ;

ALTER TABLE public.app_updates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "app_updates_select" ON public.app_updates
  FOR SELECT USING (
    active = true
    OR public.get_my_role() = 'admin'
  );

CREATE POLICY "app_updates_insert_admin" ON public.app_updates
  FOR INSERT WITH CHECK (public.get_my_role() = 'admin');

CREATE POLICY "app_updates_update_admin" ON public.app_updates
  FOR UPDATE USING (public.get_my_role() = 'admin');

CREATE POLICY "app_updates_delete_admin" ON public.app_updates
  FOR DELETE USING (public.get_my_role() = 'admin');
