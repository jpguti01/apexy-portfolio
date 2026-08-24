-- ============================================================
-- MIGRATION — Apex Achievements 2.0 (Fase 3 Batch A)
-- 28 conquistas: discovery (12) + community (8) + hidden (8)
-- ============================================================

-- Discovery (12) — Catálogo / Marketplace social
INSERT INTO achievements (slug, title, description, icon, category, difficulty, celebration, xp_reward, condition_json, sort_order, requires_proof, proof_type, prerequisite_slug, is_hidden) VALUES
  ('first_post_save',   'Curador',            'Salve seu primeiro post no catálogo',           'bookmark',       'discovery', 'facil',   'toast',      10,   '{"type":"post_save_count","value":1}',   100, false, 'auto', NULL,                false),
  ('post_save_10',      'Colecionador',       'Salve 10 posts',                                'bookmark',       'discovery', 'normal',  'toast',      50,   '{"type":"post_save_count","value":10}',  101, false, 'auto', 'first_post_save',   false),
  ('post_save_50',      'Biblioteca Pessoal', 'Salve 50 posts',                                'library',        'discovery', 'medio',   'animated',   200,  '{"type":"post_save_count","value":50}',  102, false, 'auto', 'post_save_10',      false),
  ('post_save_200',     'Mestre Curador',     'Salve 200 posts',                               'library',        'discovery', 'dificil', 'animated',   800,  '{"type":"post_save_count","value":200}', 103, false, 'auto', 'post_save_50',      false),
  ('first_comment',     'Engajado',           'Comente em um post pela primeira vez',          'message-circle', 'discovery', 'facil',   'toast',      10,   '{"type":"comment_count","value":1}',     104, false, 'auto', NULL,                false),
  ('comments_50',       'Voz da Comunidade',  'Faça 50 comentários no catálogo',               'message-circle', 'discovery', 'normal',  'toast',      50,   '{"type":"comment_count","value":50}',    105, false, 'auto', 'first_comment',     false),
  ('first_follow',      'Influenciado',       'Siga seu primeiro criador',                     'user-plus',      'discovery', 'facil',   'toast',      10,   '{"type":"follow_creator_count","value":1}',  106, false, 'auto', NULL,            false),
  ('follow_5',          'Tribo Crescendo',    'Siga 5 criadores',                              'user-plus',      'discovery', 'normal',  'toast',      50,   '{"type":"follow_creator_count","value":5}',  107, false, 'auto', 'first_follow',  false),
  ('follow_20',         'Ecossistema',        'Siga 20 criadores',                             'users',          'discovery', 'medio',   'animated',   200,  '{"type":"follow_creator_count","value":20}', 108, false, 'auto', 'follow_5',      false),
  ('content_marathon',  'Maratonista',        'Salve 10 posts em um único dia',                'flame',          'discovery', 'medio',   'animated',   200,  '{"type":"post_save_count","value":10}',  109, false, 'auto', NULL,                false),
  ('first_live',        'Audiência Premier',  'Assista sua primeira live',                     'video',          'discovery', 'normal',  'toast',      50,   '{"type":"post_save_count","value":1}',   110, false, 'auto', NULL,                false),
  ('comments_200',      'Vozeiro',            'Faça 200 comentários',                          'message-circle', 'discovery', 'medio',   'animated',   200,  '{"type":"comment_count","value":200}',   111, false, 'auto', 'comments_50',       false)
ON CONFLICT (slug) DO NOTHING;

-- Community (8) — Criar / posts publicados
INSERT INTO achievements (slug, title, description, icon, category, difficulty, celebration, xp_reward, condition_json, sort_order, requires_proof, proof_type, prerequisite_slug, is_hidden) VALUES
  ('first_post',     'Voz Pública',     'Publique seu primeiro post',              'pen-square',     'community', 'facil',   'toast',      10,  '{"type":"post_published_count","value":1}',   120, false, 'auto', NULL,           false),
  ('posts_5',        'Construtor',      'Publique 5 posts',                        'pen-square',     'community', 'normal',  'toast',      50,  '{"type":"post_published_count","value":5}',   121, false, 'auto', 'first_post',   false),
  ('posts_20',       'Voz Ativa',       'Publique 20 posts',                       'pen-square',     'community', 'medio',   'animated',   200, '{"type":"post_published_count","value":20}',  122, false, 'auto', 'posts_5',      false),
  ('posts_100',      'Influenciador',   'Publique 100 posts',                      'crown',          'community', 'dificil', 'animated',   800, '{"type":"post_published_count","value":100}', 123, false, 'auto', 'posts_20',     false),
  ('post_featured',  'Destaque',        'Tenha um post viralizado pelo time Apex', 'star',           'community', 'medio',   'animated',   200, '{"type":"post_published_count","value":1}',   124, true,  'auto', NULL,           false),
  ('post_loved',     'Curtido',         'Receba 10 curtidas em um único post',     'heart',          'community', 'normal',  'toast',      50,  '{"type":"post_published_count","value":1}',   125, false, 'auto', NULL,           false),
  ('mentor',         'Mentor',          'Responda 10 comentários nos seus posts',  'message-circle', 'community', 'normal',  'toast',      50,  '{"type":"comment_count","value":10}',         126, false, 'auto', NULL,           false),
  ('post_streak_7',  'Criador Diário',  'Publique 7 dias seguidos',                'flame',          'community', 'dificil', 'animated',   800, '{"type":"post_published_count","value":7}',   127, false, 'auto', NULL,           false)
ON CONFLICT (slug) DO NOTHING;

-- Hidden (8) — escondidas até desbloqueadas
INSERT INTO achievements (slug, title, description, icon, category, difficulty, celebration, xp_reward, condition_json, sort_order, requires_proof, proof_type, prerequisite_slug, is_hidden) VALUES
  ('birthday_checkin',   'Aniversariante',     'Faça check-in no seu aniversário',            'gift',       'daily',       'medio',   'fullscreen', 200,  '{"type":"checkin_count","value":1}',   200, false, 'auto', NULL, true),
  ('night_owl_extreme',  'Coruja Extrema',     'Check-in entre 2-5h da manhã',                'moon',       'daily',       'medio',   'animated',   200,  '{"type":"morning_checkin","value":1}', 201, false, 'auto', NULL, true),
  ('early_bird_extreme', 'Madrugador Extremo', 'Check-in às 5h da manhã',                     'sunrise',    'daily',       'medio',   'animated',   200,  '{"type":"morning_checkin","value":1}', 202, false, 'auto', NULL, true),
  ('full_combo_day',     'Maratonista Total',  '7 dias seguidos com TODOS hábitos completos', 'crown',      'consistency', 'ultra',   'fullscreen', 3000, '{"type":"streak","value":7}',          203, false, 'auto', NULL, true),
  ('comeback_30d',       'Resiliente',         'Volte ao app após 30 dias inativo',           'rotate-ccw', 'journey',     'medio',   'animated',   200,  '{"type":"checkin_count","value":1}',   204, false, 'auto', NULL, true),
  ('detective',          'Detetive',           'Descobriu o easter egg em /dev',              'search',     'platform',    'medio',   'animated',   200,  '{"type":"pwa_installed","value":1}',   205, false, 'auto', NULL, true),
  ('multilingual',       'Multilinguista',     'Trocou idioma da conta',                      'globe',      'platform',    'facil',   'toast',      10,   '{"type":"checkin_count","value":1}',   206, false, 'auto', NULL, true),
  ('winter_soldier',     'Anti-Frio',          'Check-in numa madrugada de inverno',          'snowflake',  'daily',       'normal',  'toast',      50,   '{"type":"morning_checkin","value":1}', 207, false, 'auto', NULL, true)
ON CONFLICT (slug) DO NOTHING;
