-- ============================================================
-- 20260529_001_add_doctor_settings_cover_position_y
-- ------------------------------------------------------------
-- Permite ao doctor ajustar QUAL parte vertical da capa é exibida
-- quando a imagem é maior que o aspect-ratio da capa (220x≈1600).
-- Antes: object-cover sempre center — quem subia foto vertical
-- só via o meio. Agora: slider no lightbox da capa salva 0-100 e
-- a capa renderiza com object-position: 50% Y%.
--
-- Aplicado em PROD via MCP. Arquivo versionado pra environments
-- futuros.
-- ============================================================

ALTER TABLE public.doctor_settings
  ADD COLUMN IF NOT EXISTS cover_position_y smallint NOT NULL DEFAULT 50
  CHECK (cover_position_y >= 0 AND cover_position_y <= 100);

COMMENT ON COLUMN public.doctor_settings.cover_position_y IS
'Posição vertical do crop da capa (0-100). 50 = center. 0 = topo. 100 = base. Renderizado como object-position: 50% Y%';
