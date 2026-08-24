-- ============================================================
-- MIGRATION — Apex Achievements 2.0 (Fase 3 Batch C)
-- 20 conquistas: wearables (10) + health_data (8) + 2 hidden extras
-- ============================================================

-- Wearables (10) — Junction sync
INSERT INTO achievements (slug, title, description, icon, category, difficulty, celebration, xp_reward, condition_json, sort_order, requires_proof, proof_type, prerequisite_slug, is_hidden) VALUES
  ('first_wearable',     'Sincronizou',          'Sincronize seu primeiro dispositivo',          'watch',         'wearables', 'facil',   'toast',      10,   '{"type":"wearable_synced","value":1}',           170, false, 'auto', NULL,             false),
  ('steps_10k_1d',       '10K Passos',           '10.000 passos em um dia',                      'footprints',    'wearables', 'facil',   'toast',      10,   '{"type":"wearable_steps_streak","value":1}',     171, false, 'auto', 'first_wearable', false),
  ('steps_10k_7d',       'Caminhante',           '10K passos por 7 dias seguidos',               'footprints',    'wearables', 'normal',  'toast',      50,   '{"type":"wearable_steps_streak","value":7}',     172, false, 'auto', 'steps_10k_1d',   false),
  ('steps_10k_30d',      'Andarilho',            '10K passos por 30 dias seguidos',              'footprints',    'wearables', 'medio',   'animated',   200,  '{"type":"wearable_steps_streak","value":30}',    173, false, 'auto', 'steps_10k_7d',   false),
  ('sleep_7h_7d',        'Dormidor',             'Sono >7h por 7 dias',                          'bed',           'wearables', 'normal',  'toast',      50,   '{"type":"wearable_sleep_streak","value":7}',     174, false, 'auto', 'first_wearable', false),
  ('sleep_7h_30d',       'Atleta Noturno',       'Sono >7h por 30 dias',                         'bed',           'wearables', 'medio',   'animated',   200,  '{"type":"wearable_sleep_streak","value":30}',    175, false, 'auto', 'sleep_7h_7d',    false),
  ('sleep_7h_90d',       'Recuperação Total',    'Sono >7h por 90 dias',                         'moon',          'wearables', 'dificil', 'animated',   800,  '{"type":"wearable_sleep_streak","value":90}',    176, false, 'auto', 'sleep_7h_30d',   false),
  ('hr_athlete',         'Coração de Atleta',    'FC repouso <60bpm por 30 dias',                'heart',         'wearables', 'dificil', 'animated',   800,  '{"type":"wearable_synced","value":1}',           177, false, 'auto', NULL,             false),
  ('marathon_steps',     'Maratonista Digital',  'Acumule 250km em passos',                      'trending-up',   'wearables', 'medio',   'animated',   200,  '{"type":"wearable_steps_streak","value":1}',     178, false, 'auto', NULL,             false),
  ('wearable_90d',       'Quem Mede Melhora',    '90 dias com dispositivo ativo',                'activity',      'wearables', 'medio',   'animated',   200,  '{"type":"wearable_synced","value":1}',           179, false, 'auto', NULL,             false)
ON CONFLICT (slug) DO NOTHING;

-- Health Data (8) — Lab exams + medições
INSERT INTO achievements (slug, title, description, icon, category, difficulty, celebration, xp_reward, condition_json, sort_order, requires_proof, proof_type, prerequisite_slug, is_hidden) VALUES
  ('first_lab',           'Primeiro Exame',       'Anexe seu primeiro exame laboratorial',     'file-text', 'health_data', 'facil',   'toast',    10,   '{"type":"lab_exam_count","value":1}',  180, false, 'auto', NULL, false),
  ('lab_battery_5',       'Bateria Completa',     'Tenha 5 exames distintos anexados',         'file-text', 'health_data', 'normal',  'toast',    50,   '{"type":"lab_exam_count","value":5}',  181, false, 'auto', 'first_lab', false),
  ('lab_followup_year',   'Acompanhamento',       'Exames a cada 6 meses por 1 ano',           'calendar',  'health_data', 'medio',   'animated', 200,  '{"type":"lab_exam_count","value":4}',  182, false, 'auto', 'lab_battery_5', false),
  ('lab_10',              'Profundidade',         '10 exames anexados',                        'folder',    'health_data', 'normal',  'toast',    50,   '{"type":"lab_exam_count","value":10}', 183, false, 'auto', 'lab_battery_5', false),
  ('lab_25',              'Histórico Médico',     '25 exames anexados',                        'folder',    'health_data', 'medio',   'animated', 200,  '{"type":"lab_exam_count","value":25}', 184, false, 'auto', 'lab_10', false),
  ('body_measure_3x',     'Transparente',         '3 medições corporais com profissional',     'activity',  'health_data', 'normal',  'toast',    50,   '{"type":"body_composition_count","value":3}', 185, false, 'auto', NULL, false),
  ('lab_documents_50',    'Investigador',         '50 documentos médicos anexados',            'folder',    'health_data', 'dificil', 'animated', 800,  '{"type":"lab_exam_count","value":50}', 186, false, 'auto', 'lab_25', false),
  ('lab_secret',          'Achado Importante',    'Conquista secreta de exames',               'sparkles',  'health_data', 'medio',   'animated', 200,  '{"type":"lab_exam_count","value":7}',  187, false, 'auto', NULL, true)
ON CONFLICT (slug) DO NOTHING;

-- Hidden extras (2)
INSERT INTO achievements (slug, title, description, icon, category, difficulty, celebration, xp_reward, condition_json, sort_order, requires_proof, proof_type, prerequisite_slug, is_hidden) VALUES
  ('record_breaker', 'Recordista Pessoal', '3 PRs em medições no mesmo mês', 'trophy', 'body',    'medio', 'animated', 200, '{"type":"body_composition_count","value":3}', 208, false, 'auto',            NULL, true),
  ('phoenix',        'Comeback do Ano',    '-5kg após plateau de 60 dias',   'flame',  'body',    'medio', 'animated', 200, '{"type":"weight_loss","value":5}',            209, true,  'doctor_measured', NULL, true)
ON CONFLICT (slug) DO NOTHING;
