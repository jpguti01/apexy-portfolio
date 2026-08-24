-- ============================================================
-- MIGRATION — Achievements v2 schema backfill (prerequisito Fase 3)
-- Aplica esquema que estava em 20260423_001 mas nunca foi ao remote.
-- Idempotente: ADD COLUMN IF NOT EXISTS + DROP COLUMN IF EXISTS.
-- ============================================================

-- 1. Adiciona colunas novas em achievements (idempotente)
ALTER TABLE achievements
  ADD COLUMN IF NOT EXISTS difficulty text,
  ADD COLUMN IF NOT EXISTS requires_proof boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS proof_type text NOT NULL DEFAULT 'auto',
  ADD COLUMN IF NOT EXISTS prerequisite_slug text;

-- 2. Backfill difficulty por slug — categorias existentes

-- Daily (6)
UPDATE achievements SET difficulty='facil',   proof_type='auto'            WHERE slug='first_checkin'     AND difficulty IS NULL;
UPDATE achievements SET difficulty='facil',   proof_type='auto'            WHERE slug='streak_3'          AND difficulty IS NULL;
UPDATE achievements SET difficulty='normal',  proof_type='auto'            WHERE slug='streak_7'          AND difficulty IS NULL;
UPDATE achievements SET difficulty='medio',   proof_type='auto'            WHERE slug='streak_30'         AND difficulty IS NULL;
UPDATE achievements SET difficulty='dificil', proof_type='auto'            WHERE slug='streak_90'         AND difficulty IS NULL;
UPDATE achievements SET difficulty='normal',  proof_type='manual_checkin'  WHERE slug='hydration_master'  AND difficulty IS NULL;

-- Body (5)
UPDATE achievements SET difficulty='facil',   proof_type='manual_checkin', requires_proof=true WHERE slug='first_weight'  AND difficulty IS NULL;
UPDATE achievements SET difficulty='facil',   proof_type='doctor_measured',requires_proof=true WHERE slug='lost_1kg'      AND difficulty IS NULL;
UPDATE achievements SET difficulty='normal',  proof_type='doctor_measured',requires_proof=true WHERE slug='lost_5kg'      AND difficulty IS NULL;
UPDATE achievements SET difficulty='medio',   proof_type='doctor_measured',requires_proof=true WHERE slug='lost_10kg'     AND difficulty IS NULL;
UPDATE achievements SET difficulty='normal',  proof_type='doctor_measured',requires_proof=true WHERE slug='muscle_gain'   AND difficulty IS NULL;

-- Milestone (6)
UPDATE achievements SET difficulty='facil',   proof_type='manual_checkin'  WHERE slug='workouts_10'       AND difficulty IS NULL;
UPDATE achievements SET difficulty='normal',  proof_type='manual_checkin'  WHERE slug='workouts_50'       AND difficulty IS NULL;
UPDATE achievements SET difficulty='medio',   proof_type='manual_checkin'  WHERE slug='workouts_100'      AND difficulty IS NULL;
UPDATE achievements SET difficulty='facil',   proof_type='manual_checkin'  WHERE slug='meals_logged_7'    AND difficulty IS NULL;
UPDATE achievements SET difficulty='facil',   proof_type='auto'            WHERE slug='first_plan'        AND difficulty IS NULL;
UPDATE achievements SET difficulty='normal',  proof_type='auto'            WHERE slug='first_pro_plan'    AND difficulty IS NULL;

-- Social (6)
UPDATE achievements SET difficulty='facil',   proof_type='auto'            WHERE slug='first_share'       AND difficulty IS NULL;
UPDATE achievements SET difficulty='normal',  proof_type='auto'            WHERE slug='shares_10'         AND difficulty IS NULL;
UPDATE achievements SET difficulty='normal',  proof_type='auto'            WHERE slug='referral_1'        AND difficulty IS NULL;
UPDATE achievements SET difficulty='medio',   proof_type='auto'            WHERE slug='referral_3'        AND difficulty IS NULL;
UPDATE achievements SET difficulty='dificil', proof_type='auto'            WHERE slug='referral_5'        AND difficulty IS NULL;
UPDATE achievements SET difficulty='ultra',   proof_type='auto'            WHERE slug='referral_10'       AND difficulty IS NULL;

-- Creator (11) — mapeia tier → difficulty
UPDATE achievements SET difficulty='facil',   proof_type='auto' WHERE slug='creator_first_post'       AND difficulty IS NULL;
UPDATE achievements SET difficulty='facil',   proof_type='auto' WHERE slug='creator_first_video'      AND difficulty IS NULL;
UPDATE achievements SET difficulty='normal',  proof_type='auto' WHERE slug='creator_posts_10'         AND difficulty IS NULL;
UPDATE achievements SET difficulty='normal',  proof_type='auto' WHERE slug='creator_videos_25'        AND difficulty IS NULL;
UPDATE achievements SET difficulty='medio',   proof_type='auto' WHERE slug='creator_posts_50'         AND difficulty IS NULL;
UPDATE achievements SET difficulty='facil',   proof_type='auto' WHERE slug='creator_streak_3w'        AND difficulty IS NULL;
UPDATE achievements SET difficulty='normal',  proof_type='auto' WHERE slug='creator_streak_8w'        AND difficulty IS NULL;
UPDATE achievements SET difficulty='dificil', proof_type='auto' WHERE slug='creator_streak_24w'       AND difficulty IS NULL;
UPDATE achievements SET difficulty='facil',   proof_type='auto' WHERE slug='creator_first_save'       AND difficulty IS NULL;
UPDATE achievements SET difficulty='normal',  proof_type='auto' WHERE slug='creator_saves_100'        AND difficulty IS NULL;
UPDATE achievements SET difficulty='medio',   proof_type='auto' WHERE slug='creator_likes_1000'       AND difficulty IS NULL;
UPDATE achievements SET difficulty='dificil', proof_type='auto' WHERE slug='creator_added_50'         AND difficulty IS NULL;
UPDATE achievements SET difficulty='facil',   proof_type='auto' WHERE slug='creator_rank_construtor'  AND difficulty IS NULL;
UPDATE achievements SET difficulty='dificil', proof_type='auto' WHERE slug='creator_rank_autoridade'  AND difficulty IS NULL;
UPDATE achievements SET difficulty='ultra',   proof_type='auto' WHERE slug='creator_rank_apice'       AND difficulty IS NULL;
UPDATE achievements SET difficulty='medio',   proof_type='auto' WHERE slug='creator_knowledge_5'      AND difficulty IS NULL;

-- Fallback: qualquer linha ainda NULL vira 'normal'
UPDATE achievements SET difficulty='normal' WHERE difficulty IS NULL;

-- 3. Recalcula xp_reward e celebration onde os valores diferem da escala nova
UPDATE achievements SET
  xp_reward = CASE difficulty
    WHEN 'facil'   THEN 10
    WHEN 'normal'  THEN 50
    WHEN 'medio'   THEN 200
    WHEN 'dificil' THEN 800
    WHEN 'ultra'   THEN 3000
  END,
  celebration = CASE difficulty
    WHEN 'facil'   THEN 'toast'
    WHEN 'normal'  THEN 'toast'
    WHEN 'medio'   THEN 'animated'
    WHEN 'dificil' THEN 'animated'
    WHEN 'ultra'   THEN 'fullscreen'
  END;

-- 4. Prerequisite chains (existentes)
UPDATE achievements SET prerequisite_slug='streak_3'    WHERE slug='streak_7'      AND prerequisite_slug IS NULL;
UPDATE achievements SET prerequisite_slug='streak_7'    WHERE slug='streak_30'     AND prerequisite_slug IS NULL;
UPDATE achievements SET prerequisite_slug='streak_30'   WHERE slug='streak_90'     AND prerequisite_slug IS NULL;
UPDATE achievements SET prerequisite_slug='lost_1kg'    WHERE slug='lost_5kg'      AND prerequisite_slug IS NULL;
UPDATE achievements SET prerequisite_slug='lost_5kg'    WHERE slug='lost_10kg'     AND prerequisite_slug IS NULL;
UPDATE achievements SET prerequisite_slug='workouts_10' WHERE slug='workouts_50'   AND prerequisite_slug IS NULL;
UPDATE achievements SET prerequisite_slug='workouts_50' WHERE slug='workouts_100'  AND prerequisite_slug IS NULL;
UPDATE achievements SET prerequisite_slug='first_share' WHERE slug='shares_10'     AND prerequisite_slug IS NULL;
UPDATE achievements SET prerequisite_slug='referral_1'  WHERE slug='referral_3'    AND prerequisite_slug IS NULL;
UPDATE achievements SET prerequisite_slug='referral_3'  WHERE slug='referral_5'    AND prerequisite_slug IS NULL;
UPDATE achievements SET prerequisite_slug='referral_5'  WHERE slug='referral_10'   AND prerequisite_slug IS NULL;

-- 5. Torna difficulty NOT NULL + adiciona constraints (idempotente via DROP IF EXISTS)
ALTER TABLE achievements ALTER COLUMN difficulty SET NOT NULL;

ALTER TABLE achievements DROP CONSTRAINT IF EXISTS achievements_difficulty_check;
ALTER TABLE achievements ADD CONSTRAINT achievements_difficulty_check
  CHECK (difficulty IN ('facil','normal','medio','dificil','ultra'));

ALTER TABLE achievements DROP CONSTRAINT IF EXISTS achievements_proof_type_check;
ALTER TABLE achievements ADD CONSTRAINT achievements_proof_type_check
  CHECK (proof_type IN ('auto','photo','doctor_measured','manual_checkin'));

ALTER TABLE achievements DROP CONSTRAINT IF EXISTS achievements_prerequisite_fk;
ALTER TABLE achievements ADD CONSTRAINT achievements_prerequisite_fk
  FOREIGN KEY (prerequisite_slug) REFERENCES achievements(slug) ON DELETE SET NULL;

-- 6. Remove coluna tier (substituída por difficulty)
ALTER TABLE achievements DROP COLUMN IF EXISTS tier;

-- 7. Seed das conquistas v2 adicionais (idempotente)
INSERT INTO achievements
  (slug, title, description, icon, category, difficulty, celebration,
   xp_reward, condition_json, sort_order, requires_proof, proof_type, prerequisite_slug)
VALUES
  -- Daily (+5)
  ('morning_checkin_first', 'Coruja Matutina',    'Primeiro check-in antes das 8h',                    'sunrise',      'daily',       'facil',   'toast',      10,   '{"type":"morning_checkin","value":1}',         24, false, 'auto',            NULL),
  ('weekend_streak_4',      'Fim de Semana Firme','4 fins de semana consecutivos com check-in',        'calendar',     'daily',       'normal',  'toast',      50,   '{"type":"streak_weekend_weeks","value":4}',    25, false, 'auto',            NULL),
  ('streak_60',             '60 Dias Sem Falhar', '60 dias seguidos de check-in',                      'flame',        'daily',       'medio',   'animated',   200,  '{"type":"streak","value":60}',                 26, false, 'auto',            'streak_30'),
  ('streak_180',            'Meio Ano de Fogo',   '180 dias seguidos de check-in',                     'flame',        'daily',       'dificil', 'animated',   800,  '{"type":"streak","value":180}',                27, false, 'auto',            'streak_90'),
  ('streak_365',            'Um Ano Completo',    '365 dias seguidos de check-in',                     'trophy',       'daily',       'ultra',   'fullscreen', 3000, '{"type":"streak","value":365}',                28, false, 'auto',            'streak_180'),

  -- Body (+7)
  ('first_progress_photo',   'Antes e Depois',    'Primeira foto de progresso enviada',                'camera',       'body',        'facil',   'toast',      10,   '{"type":"weight_count","value":1}',            29, true,  'photo',           NULL),
  ('body_fat_measured_first','Primeira Medição',  'Primeira medição de gordura corporal',              'activity',     'body',        'normal',  'toast',      50,   '{"type":"body_composition_count","value":1}',  30, true,  'doctor_measured', NULL),
  ('measurements_10x',       '10 Medições',       '10 registros de composição corporal',               'activity',     'body',        'medio',   'animated',   200,  '{"type":"body_composition_count","value":10}', 31, false, 'auto',            NULL),
  ('body_fat_drop_3pct',     '-3% de Gordura',    'Reduza 3 pontos percentuais de gordura corporal',   'trending-down','body',        'medio',   'animated',   200,  '{"type":"body_fat_drop","value":3}',           32, true,  'doctor_measured', NULL),
  ('lost_20kg',              'Meta dos 20',       'Perca 20kg do peso inicial',                        'trending-down','body',        'dificil', 'animated',   800,  '{"type":"weight_loss","value":20}',            33, true,  'doctor_measured', 'lost_10kg'),
  ('lost_30kg',              'Transformação Total','Perca 30kg do peso inicial',                       'trending-down','body',        'ultra',   'fullscreen', 3000, '{"type":"weight_loss","value":30}',            34, true,  'doctor_measured', 'lost_20kg'),
  ('transformation_1yr',     '1 Ano em Fotos',    '365 dias entre primeira e última foto de progresso','image',        'body',        'ultra',   'fullscreen', 3000, '{"type":"weight_count","value":2}',            35, true,  'photo',           NULL),

  -- Milestone (+5)
  ('xp_5000',                '5.000 XP',          'Acumule 5.000 XP',                                  'star',         'milestone',   'medio',   'animated',   200,  '{"type":"xp_threshold","value":5000}',         36, false, 'auto',            NULL),
  ('xp_10000',               '10.000 XP',         'Acumule 10.000 XP',                                 'star',         'milestone',   'dificil', 'animated',   800,  '{"type":"xp_threshold","value":10000}',        37, false, 'auto',            'xp_5000'),
  ('level_50',               'Nível 50',           'Alcance o nível 50',                                'crown',        'milestone',   'dificil', 'animated',   800,  '{"type":"level_threshold","value":50}',        38, false, 'auto',            NULL),
  ('xp_25000',               '25.000 XP',         'Acumule 25.000 XP',                                 'sparkles',     'milestone',   'ultra',   'fullscreen', 3000, '{"type":"xp_threshold","value":25000}',        39, false, 'auto',            'xp_10000'),
  ('level_100',              'Nível Centenário',  'Alcance o nível 100',                               'crown',        'milestone',   'ultra',   'fullscreen', 3000, '{"type":"level_threshold","value":100}',       40, false, 'auto',            'level_50'),

  -- Consistency (+9)
  ('checkin_weekdays_5',    'Semana Útil Zerada', 'Check-in segunda a sexta na mesma semana',           'calendar-check','consistency','facil',  'toast',      10,   '{"type":"checkin_all_weekdays","value":1}',    41, false, 'auto',            NULL),
  ('workouts_5',            'Primeiros 5 Treinos','Complete 5 treinos',                                 'dumbbell',     'consistency', 'facil',   'toast',      10,   '{"type":"workout_count","value":5}',           42, false, 'auto',            NULL),
  ('workouts_per_week_4',   '4 Treinos na Semana','Complete 4 treinos em 7 dias',                      'dumbbell',     'consistency', 'normal',  'toast',      50,   '{"type":"workout_count","value":4}',           43, false, 'auto',            NULL),
  ('checkin_full_week',     '7 de 7',             'Check-in em todos os 7 dias da semana',              'check-square', 'consistency', 'normal',  'toast',      50,   '{"type":"checkin_full_week","value":1}',       44, false, 'auto',            NULL),
  ('workout_streak_14',     '2 Semanas Treinando','14 dias consecutivos com treino',                    'dumbbell',     'consistency', 'normal',  'toast',      50,   '{"type":"workout_streak","value":14}',         45, false, 'auto',            NULL),
  ('workout_streak_30',     '1 Mês Treinando',    '30 dias consecutivos com treino',                    'dumbbell',     'consistency', 'medio',   'animated',   200,  '{"type":"workout_streak","value":30}',         46, false, 'auto',            'workout_streak_14'),
  ('workouts_200',          '200 Treinos',        'Complete 200 treinos',                               'trophy',       'consistency', 'dificil', 'animated',   800,  '{"type":"workout_count","value":200}',         47, false, 'auto',            'workouts_100'),
  ('workouts_500',          '500 Treinos',        'Complete 500 treinos',                               'trophy',       'consistency', 'ultra',   'fullscreen', 3000, '{"type":"workout_count","value":500}',         48, false, 'auto',            'workouts_200'),
  ('meals_logged_30',       '30 Refeições Registradas','30 dias com "segui o plano" marcado',          'utensils',     'consistency', 'normal',  'toast',      50,   '{"type":"meals_logged","value":30}',           49, false, 'auto',            NULL),

  -- Nutrition (+9)
  ('first_meal_photo',      'Primeira Foto da Refeição','Envie foto da primeira refeição',              'camera',       'nutrition',   'facil',   'toast',      10,   '{"type":"meals_logged","value":1}',            50, true,  'photo',           NULL),
  ('plan_accepted',         'Plano Aceito',       'Aceite seu primeiro plano nutricional',              'file-check',   'nutrition',   'facil',   'toast',      10,   '{"type":"plan_count","value":1}',              51, false, 'auto',            NULL),
  ('meals_logged_14',       '14 Dias de Refeições','14 dias com refeições registradas',                 'utensils',     'nutrition',   'normal',  'toast',      50,   '{"type":"meals_logged","value":14}',           52, false, 'auto',            NULL),
  ('plan_adherence_week',   'Semana Perfeita',    '80% de adesão ao plano em 7 dias',                   'target',       'nutrition',   'normal',  'toast',      50,   '{"type":"meals_logged","value":6}',            53, false, 'auto',            NULL),
  ('meals_logged_50_new',   '50 Refeições Fotografadas','50 fotos de refeições enviadas',               'image',        'nutrition',   'medio',   'animated',   200,  '{"type":"meals_logged","value":50}',           54, true,  'photo',           'first_meal_photo'),
  ('plan_adherence_month',  'Mês Alinhado',       '80% de adesão em 30 dias',                           'target',       'nutrition',   'medio',   'animated',   200,  '{"type":"meals_logged","value":24}',           55, false, 'auto',            'plan_adherence_week'),
  ('nutrition_streak_60',   '60 Dias Registrando','60 dias consecutivos com refeição registrada',       'utensils',     'nutrition',   'dificil', 'animated',   800,  '{"type":"meals_logged","value":60}',           56, false, 'auto',            NULL),
  ('plan_adherence_quarter','Trimestre Perfeito', '80% de adesão em 90 dias',                           'target',       'nutrition',   'dificil', 'animated',   800,  '{"type":"meals_logged","value":72}',           57, false, 'auto',            'plan_adherence_month'),
  ('plan_adherence_year',   'Ano de Disciplina',  '80% de adesão em 365 dias',                          'crown',        'nutrition',   'ultra',   'fullscreen', 3000, '{"type":"meals_logged","value":292}',          58, false, 'auto',            'plan_adherence_quarter'),

  -- Journey (+9)
  ('onboarding_completed',  'Onboarding Concluído','Complete o onboarding',                             'rocket',       'journey',     'facil',   'toast',      10,   '{"type":"onboarding_completed","value":1}',    59, false, 'auto',            NULL),
  ('first_login',           'Bem-vindo ao Apex',  'Primeiro login no app',                              'log-in',       'journey',     'facil',   'toast',      10,   '{"type":"checkin_count","value":0}',           60, false, 'auto',            NULL),
  ('profile_complete',      'Perfil 100%',        'Preencha todos os campos do perfil',                 'user-check',   'journey',     'facil',   'toast',      10,   '{"type":"onboarding_completed","value":1}',    61, false, 'auto',            NULL),
  ('first_consultation',    '1ª Consulta',        'Primeira consulta confirmada',                       'stethoscope',  'journey',     'normal',  'toast',      50,   '{"type":"appointments_confirmed","value":1}',  62, false, 'auto',            NULL),
  ('first_plan_received',   '1º Plano Recebido',  'Receba seu primeiro plano profissional',             'clipboard',    'journey',     'normal',  'toast',      50,   '{"type":"pro_plan_count","value":1}',          63, false, 'auto',            NULL),
  ('consultations_5',       '5 Consultas',        'Complete 5 consultas',                               'stethoscope',  'journey',     'medio',   'animated',   200,  '{"type":"appointments_confirmed","value":5}',  64, false, 'auto',            'first_consultation'),
  ('subscriber_pro',        'Nível Pro',           'Assine o plano Pro ou Master',                      'crown',        'journey',     'medio',   'animated',   200,  '{"type":"subscription_tier","value":"pro"}',   65, false, 'auto',            NULL),
  ('consultations_20',      '20 Consultas',       'Complete 20 consultas',                              'stethoscope',  'journey',     'dificil', 'animated',   800,  '{"type":"appointments_confirmed","value":20}', 66, false, 'auto',            'consultations_5'),
  ('anniversary_1yr',       '1 Ano de Apex',      '365 dias desde a criação da conta',                  'gift',         'journey',     'ultra',   'fullscreen', 3000, '{"type":"account_age_days","value":365}',      67, false, 'auto',            NULL)
ON CONFLICT (slug) DO NOTHING;

-- 8. Tabela de provas (idempotente)
CREATE TABLE IF NOT EXISTS achievement_proofs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_achievement_id uuid NOT NULL REFERENCES user_achievements(id) ON DELETE CASCADE,
  proof_type text NOT NULL CHECK (proof_type IN ('auto','photo','doctor_measured','manual_checkin')),
  photo_url text,
  verified_by_doctor_id uuid REFERENCES doctors(id),
  checkin_id uuid REFERENCES daily_checkins(id),
  status text NOT NULL DEFAULT 'approved' CHECK (status IN ('pending','approved','rejected')),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_achievement_proofs_user_achievement
  ON achievement_proofs(user_achievement_id);

CREATE INDEX IF NOT EXISTS idx_achievement_proofs_status
  ON achievement_proofs(status) WHERE status = 'pending';

ALTER TABLE achievement_proofs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "proofs_select_own" ON achievement_proofs;
CREATE POLICY "proofs_select_own"
  ON achievement_proofs FOR SELECT
  TO authenticated
  USING (user_achievement_id IN (
    SELECT ua.id FROM user_achievements ua
    JOIN patients p ON p.id = ua.patient_id
    JOIN profiles pr ON pr.id = p.profile_id
    WHERE pr.user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "proofs_insert_own" ON achievement_proofs;
CREATE POLICY "proofs_insert_own"
  ON achievement_proofs FOR INSERT
  TO authenticated
  WITH CHECK (user_achievement_id IN (
    SELECT ua.id FROM user_achievements ua
    JOIN patients p ON p.id = ua.patient_id
    JOIN profiles pr ON pr.id = p.profile_id
    WHERE pr.user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "proofs_update_doctor_admin" ON achievement_proofs;
CREATE POLICY "proofs_update_doctor_admin"
  ON achievement_proofs FOR UPDATE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles
    WHERE user_id = auth.uid() AND role IN ('doctor','admin')
  ));
