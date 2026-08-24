-- ============================================================
-- water_ml em daily_checkins
-- null = nao registrado, 0 = registrou e zerou, >0 = ml ingeridos no dia
-- Consistente com padrao de weight_kg/sleep_hours/mood/trained.
-- ============================================================

ALTER TABLE public.daily_checkins
  ADD COLUMN IF NOT EXISTS water_ml integer CHECK (water_ml >= 0);
