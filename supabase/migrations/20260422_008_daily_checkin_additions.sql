-- ============================================================
-- MIGRATION 008 — daily_checkin_additions (adições livres do dia)
-- Usado pelo catálogo (community_catalog) + inputs manuais do usuário
-- ============================================================

CREATE TABLE IF NOT EXISTS public.daily_checkin_additions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id     UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  added_on       DATE NOT NULL,
  kind           TEXT NOT NULL CHECK (kind IN ('meal_free','workout_extra')),
  source         TEXT NOT NULL CHECK (source IN ('manual','community_catalog','nutri_whatsapp')),
  content_id     UUID REFERENCES public.content_items(id) ON DELETE SET NULL,
  title          TEXT NOT NULL,
  macros_json    JSONB,
  notes          TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT source_requires_content_id
    CHECK (
      (source = 'community_catalog' AND content_id IS NOT NULL)
      OR source IN ('manual','nutri_whatsapp')
    )
);

CREATE INDEX IF NOT EXISTS idx_daily_checkin_additions_patient_day
  ON public.daily_checkin_additions(patient_id, added_on DESC);
CREATE INDEX IF NOT EXISTS idx_daily_checkin_additions_content
  ON public.daily_checkin_additions(content_id) WHERE content_id IS NOT NULL;
