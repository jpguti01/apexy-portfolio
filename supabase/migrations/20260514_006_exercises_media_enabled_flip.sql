-- Exercise Library 3D — Fase 3A
-- Ativa exercises_media_enabled globalmente.
-- A flag fica ON por default; assets só aparecem quando preview_url existe no row
-- (graceful fallback — sem asset, popover não renderiza nada).
-- Rollback rápido: UPDATE com enabled_globally = false.

UPDATE public.feature_flags
SET enabled_globally = true, updated_at = now()
WHERE key = 'exercises_media_enabled';
