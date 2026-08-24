-- ============================================================
-- MIGRATION — Apex Achievements 2.0 (Fase 4 — reward_json seed)
-- Atribui recompensas tangíveis a conquistas selecionadas.
--
-- Estratégia conservadora (~30-40 rows com reward_json):
-- - Médias (200 XP) → 10 tokens IA
-- - Difíceis (800 XP) → 50 tokens IA
-- - Ultras (3000 XP) gerais → cosmetic accent_ultra_unlocked
-- - Ultras hidden → cupom 10% off (60 dias)
-- - Marcos específicos → bundles
-- ============================================================

-- Médias: 10 tokens cada
UPDATE achievements
SET reward_json = '{"type":"tokens","value":10}'::jsonb
WHERE difficulty = 'medio' AND reward_json IS NULL;

-- Difíceis: 50 tokens cada
UPDATE achievements
SET reward_json = '{"type":"tokens","value":50}'::jsonb
WHERE difficulty = 'dificil' AND reward_json IS NULL;

-- Ultras gerais (não-hidden): cosmetic genérico
UPDATE achievements
SET reward_json = '{"type":"cosmetic","id":"accent_ultra_unlocked"}'::jsonb
WHERE difficulty = 'ultra' AND is_hidden = false AND reward_json IS NULL;

-- Ultras hidden: cupom 10% off (60 dias)
UPDATE achievements
SET reward_json = '{"type":"coupon","percentage":10,"valid_days":60}'::jsonb
WHERE difficulty = 'ultra' AND is_hidden = true AND reward_json IS NULL;

-- Marcos específicos com bundles override
UPDATE achievements
SET reward_json = '{"type":"bundle","items":[{"type":"pro_days","value":3},{"type":"tokens","value":50}]}'::jsonb
WHERE slug = 'first_consultation';

UPDATE achievements
SET reward_json = '{"type":"bundle","items":[{"type":"pro_days","value":7},{"type":"tokens","value":100}]}'::jsonb
WHERE slug = 'streak_30';

UPDATE achievements
SET reward_json = '{"type":"bundle","items":[{"type":"pro_days","value":14},{"type":"tokens","value":200}]}'::jsonb
WHERE slug = 'streak_90';

UPDATE achievements
SET reward_json = '{"type":"bundle","items":[{"type":"pro_days","value":30},{"type":"public_badge","id":"verified_streaker"}]}'::jsonb
WHERE slug = 'streak_365';

UPDATE achievements
SET reward_json = '{"type":"cosmetic","id":"frame_anniversary"}'::jsonb
WHERE slug = 'anniversary_1yr';

UPDATE achievements
SET reward_json = '{"type":"public_badge","id":"transformer"}'::jsonb
WHERE slug = 'lost_30kg';
