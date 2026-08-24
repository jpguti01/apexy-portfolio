-- supabase/migrations/20260506_004_marketplace_share.sql
-- ============================================================
-- MIGRATION 004 — Marketplace M1: share-kit (links curtos + events)
-- Aditiva. Idempotente.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.marketplace_share_links (
  slug          TEXT PRIMARY KEY,
  doctor_id     UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  content_kind  TEXT NOT NULL CHECK (content_kind IN ('blog','portfolio','recipe','workout','lesson','short','profile')),
  content_id    UUID NOT NULL,
  channel       TEXT,
  utm_campaign  TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  click_count   INT NOT NULL DEFAULT 0,
  last_clicked  TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_share_links_doctor
  ON public.marketplace_share_links(doctor_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.marketplace_share_events (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id     UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  content_kind  TEXT NOT NULL,
  content_id    UUID NOT NULL,
  channel       TEXT NOT NULL CHECK (channel IN ('instagram','whatsapp','linkedin','x','copy_link','native','download_image')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_share_events_doctor
  ON public.marketplace_share_events(doctor_id, created_at DESC);

ALTER TABLE public.marketplace_share_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_share_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "share_links_select_public" ON public.marketplace_share_links;
DROP POLICY IF EXISTS "share_links_insert_owner" ON public.marketplace_share_links;
DROP POLICY IF EXISTS "share_events_insert" ON public.marketplace_share_events;
DROP POLICY IF EXISTS "share_events_select_owner" ON public.marketplace_share_events;

CREATE POLICY "share_links_select_public" ON public.marketplace_share_links
  FOR SELECT USING (true);

CREATE POLICY "share_links_insert_owner" ON public.marketplace_share_links
  FOR INSERT TO authenticated
  WITH CHECK (doctor_id IN (
    SELECT d.id FROM public.doctors d JOIN public.profiles p ON p.id = d.profile_id
    WHERE p.user_id = auth.uid()
  ));

CREATE POLICY "share_events_insert" ON public.marketplace_share_events
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "share_events_select_owner" ON public.marketplace_share_events
  FOR SELECT TO authenticated
  USING (doctor_id IN (
    SELECT d.id FROM public.doctors d JOIN public.profiles p ON p.id = d.profile_id
    WHERE p.user_id = auth.uid()
  ));

-- GRANTs explícitos (padrão do projeto)
GRANT SELECT ON public.marketplace_share_links TO anon, authenticated;
GRANT INSERT ON public.marketplace_share_links TO authenticated;
GRANT INSERT ON public.marketplace_share_events TO anon, authenticated;
GRANT SELECT ON public.marketplace_share_events TO authenticated;
