-- ============================================================
-- MIGRATION — Apex Achievements 2.0 (Fase 4 hotfix)
-- patient_rewards.source_id muda de uuid → text pra suportar
-- tier slugs ('bronze:0', etc) além de UUIDs de achievements.
-- Conversão lossless (uuid::text é estável).
-- ============================================================

DROP INDEX IF EXISTS idx_patient_rewards_unique_source;

ALTER TABLE patient_rewards
  ALTER COLUMN source_id TYPE text USING source_id::text;

CREATE UNIQUE INDEX IF NOT EXISTS idx_patient_rewards_unique_source
  ON patient_rewards(patient_id, source_type, source_id)
  WHERE source_id IS NOT NULL;
