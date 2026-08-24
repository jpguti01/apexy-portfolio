-- ============================================================================
-- Streak Protection — Plano 5D-2 (categoria D, sub-fase 2)
-- ============================================================================
ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS streak_saves_used_count INT NOT NULL DEFAULT 0
    CHECK (streak_saves_used_count >= 0),
  ADD COLUMN IF NOT EXISTS streak_saves_quota_month TEXT
    CHECK (streak_saves_quota_month ~ '^\d{4}-\d{2}$' OR streak_saves_quota_month IS NULL);

COMMENT ON COLUMN public.patients.streak_saves_used_count IS
  'Quantas vezes o paciente usou streak save no mês corrente.';
COMMENT ON COLUMN public.patients.streak_saves_quota_month IS
  'Mês corrente da cota no formato YYYY-MM. Lazy reset on-write.';

CREATE TABLE IF NOT EXISTS public.streak_save_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  saved_date DATE NOT NULL,
  cost_tokens INT NOT NULL CHECK (cost_tokens > 0),
  was_nth_save_of_month INT NOT NULL CHECK (was_nth_save_of_month >= 1),
  used_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_streak_save_events_patient
  ON public.streak_save_events(patient_id, used_at DESC);

ALTER TABLE public.streak_save_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY streak_save_events_select_self ON public.streak_save_events
  FOR SELECT USING (
    patient_id IN (
      SELECT pa.id FROM public.patients pa
      JOIN public.profiles pr ON pr.id = pa.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

CREATE POLICY streak_save_events_select_admin ON public.streak_save_events
  FOR SELECT USING (get_my_role() = 'admin');

ALTER TABLE public.daily_checkins
  DROP CONSTRAINT IF EXISTS daily_checkins_source_check;

ALTER TABLE public.daily_checkins
  ADD CONSTRAINT daily_checkins_source_check
  CHECK (source IN ('app', 'whatsapp', 'apple_health', 'google_fit', 'wearable', 'streak_save'));

COMMENT ON COLUMN public.daily_checkins.source IS
  'Canal de entrada do check-in. ''streak_save'' = check-in pseudo gerado pelo sistema quando paciente usa Streak Protection.';
