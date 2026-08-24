-- Apex Vision v1 — Camera reconhece refeicao via Claude multimodal
-- Spec: docs/superpowers/specs/2026-05-29-apex-vision-v1-design.md
-- Plan: docs/superpowers/plans/2026-05-29-apex-vision-v1.md
-- Idempotente.

-- 1) food_logs: 3 colunas novas pra audit + perf de Vision scans
ALTER TABLE food_logs
  ADD COLUMN IF NOT EXISTS vision_confidence_avg numeric,   -- 0.0-1.0 media dos items
  ADD COLUMN IF NOT EXISTS vision_inference_ms integer,     -- latencia total servidor
  ADD COLUMN IF NOT EXISTS vision_image_hash text;          -- SHA-256, audit sem reconstruir

CREATE INDEX IF NOT EXISTS food_logs_source_idx
  ON food_logs(source, created_at DESC)
  WHERE source = 'vision';

-- 2) Feature flag rollout faseado
INSERT INTO feature_flags (key, enabled_globally, rollout_pct, overrides_profile_ids)
SELECT 'vision_v1_enabled', false, 0, ARRAY[]::uuid[]
WHERE NOT EXISTS (SELECT 1 FROM feature_flags WHERE key = 'vision_v1_enabled');

-- 3) Comment doc nas colunas pra contexto futuro
COMMENT ON COLUMN food_logs.vision_confidence_avg IS
  'Apex Vision v1: media de confidence dos items detectados (0.0-1.0). Null pra logs source != vision.';
COMMENT ON COLUMN food_logs.vision_inference_ms IS
  'Apex Vision v1: latencia total do servidor (Claude multimodal + matching food_library) em ms.';
COMMENT ON COLUMN food_logs.vision_image_hash IS
  'Apex Vision v1: SHA-256 da imagem original (audit, sem armazenar imagem). Imagem deletada em 24h via cron.';
