-- supabase/migrations/20260506_005_doctor_plans_faqs.sql
-- ============================================================
-- MIGRATION 005 — Marketplace M2: planos/pacotes + FAQ + approach
-- Aditiva. Idempotente.
-- ============================================================

-- 1. Coluna approach em doctor_settings
ALTER TABLE public.doctor_settings
  ADD COLUMN IF NOT EXISTS approach TEXT
    CHECK (approach IS NULL OR char_length(approach) <= 1500);

-- 2. doctor_plans (multi-tier pricing)
CREATE TABLE IF NOT EXISTS public.doctor_plans (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id       UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  title           TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 80),
  description     TEXT CHECK (description IS NULL OR char_length(description) <= 400),
  price_brl_cents INT NOT NULL CHECK (price_brl_cents >= 0 AND price_brl_cents <= 100000000),
  duration_min    INT CHECK (duration_min IS NULL OR duration_min BETWEEN 5 AND 600),
  is_featured     BOOLEAN NOT NULL DEFAULT FALSE,
  display_order   INT NOT NULL DEFAULT 0,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_doctor_plans_doctor_active
  ON public.doctor_plans(doctor_id, display_order)
  WHERE is_active = TRUE;

ALTER TABLE public.doctor_plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "doctor_plans_select_public" ON public.doctor_plans;
DROP POLICY IF EXISTS "doctor_plans_write_owner" ON public.doctor_plans;

CREATE POLICY "doctor_plans_select_public" ON public.doctor_plans
  FOR SELECT USING (is_active = TRUE);

CREATE POLICY "doctor_plans_write_owner" ON public.doctor_plans
  FOR ALL TO authenticated
  USING (doctor_id IN (
    SELECT d.id FROM public.doctors d JOIN public.profiles p ON p.id = d.profile_id
    WHERE p.user_id = auth.uid()
  ))
  WITH CHECK (doctor_id IN (
    SELECT d.id FROM public.doctors d JOIN public.profiles p ON p.id = d.profile_id
    WHERE p.user_id = auth.uid()
  ));

GRANT SELECT ON public.doctor_plans TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.doctor_plans TO authenticated;

-- 3. doctor_faqs
CREATE TABLE IF NOT EXISTS public.doctor_faqs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id     UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  question      TEXT NOT NULL CHECK (char_length(question) BETWEEN 5 AND 200),
  answer        TEXT NOT NULL CHECK (char_length(answer) BETWEEN 10 AND 1000),
  display_order INT NOT NULL DEFAULT 0,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_doctor_faqs_doctor
  ON public.doctor_faqs(doctor_id, display_order)
  WHERE is_active = TRUE;

ALTER TABLE public.doctor_faqs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "doctor_faqs_select_public" ON public.doctor_faqs;
DROP POLICY IF EXISTS "doctor_faqs_write_owner" ON public.doctor_faqs;

CREATE POLICY "doctor_faqs_select_public" ON public.doctor_faqs
  FOR SELECT USING (is_active = TRUE);

CREATE POLICY "doctor_faqs_write_owner" ON public.doctor_faqs
  FOR ALL TO authenticated
  USING (doctor_id IN (
    SELECT d.id FROM public.doctors d JOIN public.profiles p ON p.id = d.profile_id
    WHERE p.user_id = auth.uid()
  ))
  WITH CHECK (doctor_id IN (
    SELECT d.id FROM public.doctors d JOIN public.profiles p ON p.id = d.profile_id
    WHERE p.user_id = auth.uid()
  ));

GRANT SELECT ON public.doctor_faqs TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.doctor_faqs TO authenticated;

-- 4. Triggers de updated_at (reusam tg_touch_updated_at se existir)
DROP TRIGGER IF EXISTS tg_doctor_plans_updated ON public.doctor_plans;
CREATE TRIGGER tg_doctor_plans_updated
  BEFORE UPDATE ON public.doctor_plans
  FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

DROP TRIGGER IF EXISTS tg_doctor_faqs_updated ON public.doctor_faqs;
CREATE TRIGGER tg_doctor_faqs_updated
  BEFORE UPDATE ON public.doctor_faqs
  FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();
