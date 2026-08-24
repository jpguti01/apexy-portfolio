-- ============================================================
-- Voice Mode v2 — achievement "Voz Ativa" seeded
-- ============================================================

INSERT INTO achievements (
  slug, title, description, icon, category, difficulty, celebration,
  xp_reward, condition_json, sort_order, requires_proof, proof_type,
  prerequisite_slug, is_hidden
) VALUES
  (
    'voz_ativa',
    'Voz Ativa',
    'Use o modo voz 5 vezes para registrar refeição, treino ou peso',
    'mic',
    'platform',
    'facil',
    'toast',
    30,
    '{"type":"voice_command_count","value":5}',
    310,
    false,
    'auto',
    NULL,
    false
  ),
  (
    'voz_maestria',
    'Maestria Vocal',
    'Use o modo voz 25 vezes — você fala, o Apex registra',
    'audio-lines',
    'platform',
    'medio',
    'animated',
    150,
    '{"type":"voice_command_count","value":25}',
    311,
    false,
    'auto',
    'voz_ativa',
    false
  )
ON CONFLICT (slug) DO NOTHING;
