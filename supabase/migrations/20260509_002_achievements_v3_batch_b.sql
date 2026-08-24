-- ============================================================
-- MIGRATION — Apex Achievements 2.0 (Fase 3 Batch B)
-- 28 conquistas: coach (10) + platform (10) + journey (8)
-- ============================================================

-- Coach (10) — Apex Coach IA
INSERT INTO achievements (slug, title, description, icon, category, difficulty, celebration, xp_reward, condition_json, sort_order, requires_proof, proof_type, prerequisite_slug, is_hidden) VALUES
  ('first_apex_msg',     'Primeira Conversa', 'Envie sua primeira mensagem pro Apex',        'message-square', 'coach', 'facil',   'toast',      10,   '{"type":"apex_message_count","value":1}',   130, false, 'auto', NULL, false),
  ('apex_msgs_10',       'Curioso',           'Troque 10 mensagens com o Apex',              'message-square', 'coach', 'facil',   'toast',      10,   '{"type":"apex_message_count","value":10}',  131, false, 'auto', 'first_apex_msg', false),
  ('apex_msgs_50',       'Tira-Dúvidas',      'Troque 50 mensagens com o Apex',              'message-square', 'coach', 'normal',  'toast',      50,   '{"type":"apex_message_count","value":50}',  132, false, 'auto', 'apex_msgs_10', false),
  ('apex_msgs_200',      'Companheiro',       'Troque 200 mensagens com o Apex',             'message-square', 'coach', 'medio',   'animated',   200,  '{"type":"apex_message_count","value":200}', 133, false, 'auto', 'apex_msgs_50', false),
  ('apex_confidant',     'Confidente',        '1.000 mensagens trocadas com o Apex',         'sparkles',       'coach', 'dificil', 'animated',   800,  '{"type":"apex_message_count","value":1000}',134, false, 'auto', 'apex_msgs_200', false),
  ('apex_late_night',    'Coruja Tech',       'Conversa com Apex entre 2h e 5h da manhã',    'moon',           'coach', 'medio',   'animated',   200,  '{"type":"apex_late_night","value":1}',      135, false, 'auto', NULL, false),
  ('apex_early_bird',    'Madrugador Tech',   'Apex respondeu antes das 6h da manhã',        'sunrise',        'coach', 'normal',  'toast',      50,   '{"type":"apex_late_night","value":1}',      136, false, 'auto', NULL, false),
  ('apex_problem_solver','Resolvedor',        'Apex te ajudou a resolver uma dúvida',        'check-circle',   'coach', 'normal',  'toast',      50,   '{"type":"apex_message_count","value":5}',   137, false, 'auto', NULL, false),
  ('apex_multidomain',   'Versátil',          'Use os 4 modos do Apex (clínico+lead+CFO+autofill)', 'layout-grid', 'coach', 'medio', 'animated', 200, '{"type":"apex_message_count","value":20}',  138, false, 'auto', NULL, false),
  ('apex_secret',        'Segredo Apex',      'Conquista secreta do agente Apex',            'eye-off',        'coach', 'medio',   'animated',   200,  '{"type":"apex_message_count","value":42}',  139, false, 'auto', NULL, true)
ON CONFLICT (slug) DO NOTHING;

-- Platform (10) — Tokens IA + PWA + Tour + Invites
INSERT INTO achievements (slug, title, description, icon, category, difficulty, celebration, xp_reward, condition_json, sort_order, requires_proof, proof_type, prerequisite_slug, is_hidden) VALUES
  ('first_token_spend', 'Primeiro Gasto IA',   'Gaste seu primeiro token IA',                   'coins',       'platform', 'facil',   'toast',    10,  '{"type":"tokens_spent_count","value":1}',  140, false, 'auto', NULL,                false),
  ('token_economist',   'Economista',          'Atinja seu cap mensal de tokens IA',            'piggy-bank',  'platform', 'medio',   'animated', 200, '{"type":"tokens_spent_count","value":50}', 141, false, 'auto', 'first_token_spend', false),
  ('token_grandprize',  'Grande Prêmio',       'Desbloqueie um grand prize de tokens',          'trophy',      'platform', 'dificil', 'animated', 800, '{"type":"tokens_grandprize","value":1}',   142, false, 'auto', NULL,                false),
  ('first_photo_meal',  '1ª Foto-Refeição',    'Use a IA pra reconhecer sua primeira refeição', 'image',       'platform', 'facil',   'toast',    10,  '{"type":"tokens_spent_count","value":1}',  143, false, 'auto', NULL,                false),
  ('regen_with_tokens', 'Regen com IA',        'Use tokens IA pra regenerar um plano',          'rotate-cw',   'platform', 'normal',  'toast',    50,  '{"type":"tokens_spent_count","value":2}',  144, false, 'auto', NULL,                false),
  ('pwa_installed',     'Instalei o App',      'Instale o Apex como PWA',                       'smartphone',  'platform', 'facil',   'toast',    10,  '{"type":"pwa_installed","value":1}',       145, false, 'auto', NULL,                false),
  ('tour_complete',     'Tour Completo',       'Complete o tour guiado',                        'map',         'platform', 'facil',   'toast',    10,  '{"type":"onboarding_completed","value":1}',146, false, 'auto', NULL,                false),
  ('wa_invite_1',       'Convidador',          'Convide seu primeiro amigo via WhatsApp',       'share-2',     'platform', 'facil',   'toast',    10,  '{"type":"whatsapp_invite_sent","value":1}',147, false, 'auto', NULL,                false),
  ('wa_invite_5',       'Articulador',         'Convide 5 amigos',                              'share-2',     'platform', 'normal',  'toast',    50,  '{"type":"whatsapp_invite_sent","value":5}',148, false, 'auto', 'wa_invite_1',       false),
  ('wa_invite_20',      'Embaixador',          'Convide 20 amigos',                             'megaphone',   'platform', 'medio',   'animated', 200, '{"type":"whatsapp_invite_sent","value":20}',149,false, 'auto', 'wa_invite_5',       false)
ON CONFLICT (slug) DO NOTHING;

-- Journey (8) — Marketplace 2-pontas booking
INSERT INTO achievements (slug, title, description, icon, category, difficulty, celebration, xp_reward, condition_json, sort_order, requires_proof, proof_type, prerequisite_slug, is_hidden) VALUES
  ('first_booking',     'Primeira Reserva',    'Confirme sua primeira consulta',             'calendar-check', 'journey', 'facil',   'toast',    10,  '{"type":"booking_count","value":1}',         160, false, 'auto', NULL,           false),
  ('bookings_5',        'Cliente Recorrente',  'Confirme 5 consultas',                       'calendar-check', 'journey', 'normal',  'toast',    50,  '{"type":"booking_count","value":5}',         161, false, 'auto', 'first_booking',false),
  ('bookings_20',       'Cliente VIP',         'Confirme 20 consultas',                      'calendar-check', 'journey', 'medio',   'animated', 200, '{"type":"booking_count","value":20}',        162, false, 'auto', 'bookings_5',   false),
  ('first_review',      'Avaliador',           'Avalie seu primeiro profissional',           'star',           'journey', 'facil',   'toast',    10,  '{"type":"booking_review_count","value":1}',  163, false, 'auto', NULL,           false),
  ('reviews_10',        'Crítico Construtivo', 'Avalie 10 profissionais',                    'star',           'journey', 'normal',  'toast',    50,  '{"type":"booking_review_count","value":10}', 164, false, 'auto', 'first_review', false),
  ('master_specialist', 'Especialista Master', 'Escolha seu primeiro Especialista Master',   'crown',          'journey', 'medio',   'animated', 200, '{"type":"booking_count","value":1}',         165, false, 'auto', NULL,           false),
  ('plan_changed',      'Renovador',           'Troque de profissional pela primeira vez',   'rotate-ccw',     'journey', 'normal',  'toast',    50,  '{"type":"booking_count","value":2}',         166, false, 'auto', NULL,           false),
  ('annual_renewal',    'Compromisso Anual',   'Renove plano anual',                         'calendar',       'journey', 'medio',   'animated', 200, '{"type":"booking_count","value":1}',         167, false, 'auto', NULL,           false)
ON CONFLICT (slug) DO NOTHING;
