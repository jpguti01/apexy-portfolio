-- Exercise Library 3D — Fase 1 (Feature flags)
-- Três flags pra controlar rollout das Fases 2-5.
-- Defaults seguros: viewer e smart_builder OFF (ativam manualmente após smoke).
-- media_enabled fica false aqui — vira true na Fase 3 quando assets já existem.

INSERT INTO public.feature_flags (key, enabled_globally, rollout_pct)
VALUES
  ('exercises_3d_viewer_enabled',     false, 0),
  ('exercises_media_enabled',         false, 0),
  ('exercises_smart_builder_enabled', false, 0)
ON CONFLICT (key) DO NOTHING;

-- Operação:
-- Ativar 3D viewer (Fase 2):
--   UPDATE public.feature_flags
--     SET enabled_globally = true, updated_at = now()
--     WHERE key = 'exercises_3d_viewer_enabled';
--
-- Ativar media (Fase 3, após upload de assets):
--   UPDATE public.feature_flags
--     SET enabled_globally = true, updated_at = now()
--     WHERE key = 'exercises_media_enabled';
--
-- Beta interno (override pra profiles específicos):
--   UPDATE public.feature_flags
--     SET overrides_profile_ids = array_append(overrides_profile_ids, '<profile-uuid>'),
--         updated_at = now()
--     WHERE key = 'exercises_3d_viewer_enabled';
