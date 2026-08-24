-- ============================================================
-- MIGRATION — Apex Achievements 2.0 (Fase 4 — backfill retroativo)
-- Materializa rows em patient_rewards pra unlocks pré-existentes
-- e tier histórico do paciente. Row-only — NÃO aplica side-effects
-- retroativamente (subscription não estende, tokens não creditados).
-- ============================================================

-- Backfill achievement rewards
INSERT INTO patient_rewards (patient_id, source_type, source_id, reward_type, reward_payload, status, granted_at)
SELECT
  ua.patient_id,
  'achievement',
  ua.achievement_id::text,
  (a.reward_json->>'type'),
  a.reward_json,
  CASE WHEN a.reward_json->>'type' = 'physical' THEN 'pending' ELSE 'granted' END,
  ua.unlocked_at
FROM user_achievements ua
JOIN achievements a ON a.id = ua.achievement_id
WHERE a.reward_json IS NOT NULL
ON CONFLICT (patient_id, source_type, source_id) WHERE source_id IS NOT NULL DO NOTHING;

-- Backfill tier promotion rewards (1 row simbólica por tier histórico)
WITH patient_tiers AS (
  SELECT p.id AS patient_id,
    CASE
      WHEN p.level >= 50 THEN 'apex_legend'
      WHEN p.level >= 40 THEN 'diamante'
      WHEN p.level >= 30 THEN 'platina'
      WHEN p.level >= 21 THEN 'ouro'
      WHEN p.level >= 13 THEN 'prata'
      WHEN p.level >= 6 THEN 'bronze'
      ELSE NULL END AS current_tier
  FROM patients p WHERE p.level >= 6
),
tier_list AS (
  SELECT pt.patient_id, t.tier FROM patient_tiers pt
  CROSS JOIN LATERAL (
    SELECT unnest(
      CASE pt.current_tier
        WHEN 'apex_legend' THEN ARRAY['bronze','prata','ouro','platina','diamante','apex_legend']
        WHEN 'diamante'    THEN ARRAY['bronze','prata','ouro','platina','diamante']
        WHEN 'platina'     THEN ARRAY['bronze','prata','ouro','platina']
        WHEN 'ouro'        THEN ARRAY['bronze','prata','ouro']
        WHEN 'prata'       THEN ARRAY['bronze','prata']
        WHEN 'bronze'      THEN ARRAY['bronze']
        ELSE ARRAY[]::text[] END
    ) AS tier
  ) t
)
INSERT INTO patient_rewards (patient_id, source_type, source_id, reward_type, reward_payload, status, granted_at, notes)
SELECT
  tl.patient_id, 'tier_promotion', tl.tier || ':backfill',
  CASE tl.tier
    WHEN 'bronze'      THEN 'pro_days'
    WHEN 'prata'       THEN 'tokens'
    WHEN 'ouro'        THEN 'pro_days'
    WHEN 'platina'     THEN 'public_badge'
    WHEN 'diamante'    THEN 'tokens'
    WHEN 'apex_legend' THEN 'public_badge' END,
  CASE tl.tier
    WHEN 'bronze'      THEN '{"type":"pro_days","value":3}'::jsonb
    WHEN 'prata'       THEN '{"type":"tokens","value":30}'::jsonb
    WHEN 'ouro'        THEN '{"type":"pro_days","value":7}'::jsonb
    WHEN 'platina'     THEN '{"type":"public_badge","id":"verified_athlete"}'::jsonb
    WHEN 'diamante'    THEN '{"type":"tokens","value":250}'::jsonb
    WHEN 'apex_legend' THEN '{"type":"public_badge","id":"apex_legend"}'::jsonb END,
  'granted', now(),
  'Backfill retroativo Fase 4 — side-effect NÃO aplicado (row-only)'
FROM tier_list tl
ON CONFLICT (patient_id, source_type, source_id) WHERE source_id IS NOT NULL DO NOTHING;
