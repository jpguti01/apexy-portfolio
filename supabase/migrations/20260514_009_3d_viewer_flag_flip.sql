-- Exercise Library 3D — flip 3D viewer flag ON (final activation).
-- Modal de detalhe completo aparece em click no row em /exercicios.
-- Graceful fallback: rows sem model_url mostram "Demo 3D em breve" placeholder.

UPDATE public.feature_flags
SET enabled_globally = true, updated_at = now()
WHERE key = 'exercises_3d_viewer_enabled';
