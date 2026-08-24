-- Smart Builder Fase 5 — ativa feature flag globalmente.
-- Smart builder funciona quando exercícios têm library_id (set quando pickado do catálogo);
-- ausência de library_id = botões substitute/regr/prog não aparecem (graceful).

UPDATE public.feature_flags
SET enabled_globally = true, updated_at = now()
WHERE key = 'exercises_smart_builder_enabled';
