-- ============================================================================
-- Wearables Vitals — Plano 5C (categoria C do power features)
-- ============================================================================
-- Spec: docs/superpowers/specs/2026-05-08-hoje-power-features-design.md
--
-- Adiciona campos pra dados de wearable em daily_checkins:
-- - sleep_score: 0-100 (overall quality from Apple Watch / Garmin)
-- - hr_rest_bpm: resting heart rate
-- - recovery_score: 0-100 (Whoop/Oura recovery)
-- - steps: passos do dia
-- - data_origin: provider que originou o dado quando vier de sensor
--   (apple_health | google_fit | garmin | oura | whoop). NULL = entrada manual.
--
-- Quando paciente edita um campo manualmente (smart override), data_origin
-- vira NULL e o campo passa a ser tratado como manual.
-- ============================================================================

ALTER TABLE public.daily_checkins
  ADD COLUMN IF NOT EXISTS sleep_score INT
    CHECK (sleep_score IS NULL OR (sleep_score >= 0 AND sleep_score <= 100)),
  ADD COLUMN IF NOT EXISTS hr_rest_bpm INT
    CHECK (hr_rest_bpm IS NULL OR (hr_rest_bpm >= 30 AND hr_rest_bpm <= 200)),
  ADD COLUMN IF NOT EXISTS recovery_score INT
    CHECK (recovery_score IS NULL OR (recovery_score >= 0 AND recovery_score <= 100)),
  ADD COLUMN IF NOT EXISTS steps INT
    CHECK (steps IS NULL OR steps >= 0),
  ADD COLUMN IF NOT EXISTS data_origin TEXT
    CHECK (data_origin IS NULL OR data_origin IN ('apple_health','google_fit','garmin','oura','whoop','withings','fitbit'));

COMMENT ON COLUMN public.daily_checkins.sleep_score IS
  '0-100, qualidade geral do sono (Apple Watch / Garmin / Oura).';
COMMENT ON COLUMN public.daily_checkins.hr_rest_bpm IS
  'Frequência cardíaca de repouso em bpm.';
COMMENT ON COLUMN public.daily_checkins.recovery_score IS
  '0-100, score de recovery (Whoop/Oura) — opcional.';
COMMENT ON COLUMN public.daily_checkins.steps IS
  'Passos do dia.';
COMMENT ON COLUMN public.daily_checkins.data_origin IS
  'Provider que originou os dados de sensor. NULL = entrada manual. Quando paciente edita manualmente um campo previamente sensor-driven, vira NULL pelo handler de save (smart override).';
