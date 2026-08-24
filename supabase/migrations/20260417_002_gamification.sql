-- ============================================================
-- MIGRATION 002 — Gamification: achievements, referrals, XP
-- Apex — Plataforma de Saude, Treino & Nutricao
-- ============================================================

-- 1. Achievements catalog
CREATE TABLE IF NOT EXISTS achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('daily', 'weekly', 'milestone', 'social', 'body')),
  tier TEXT NOT NULL CHECK (tier IN ('bronze', 'silver', 'gold')),
  celebration TEXT NOT NULL CHECK (celebration IN ('toast', 'animated', 'fullscreen')),
  xp_reward INT NOT NULL DEFAULT 0,
  condition_json JSONB NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
);

-- 2. User achievements (unlocked)
CREATE TABLE IF NOT EXISTS user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  achievement_id UUID NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  shared BOOLEAN NOT NULL DEFAULT false,
  UNIQUE(patient_id, achievement_id)
);

-- 3. Referrals
CREATE TABLE IF NOT EXISTS referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  referred_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'converted')),
  reward_claimed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Add columns to patients
ALTER TABLE patients ADD COLUMN IF NOT EXISTS xp INT NOT NULL DEFAULT 0;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS level INT NOT NULL DEFAULT 1;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS referral_code TEXT UNIQUE;

-- 5. Add followed_plan to daily_checkins
ALTER TABLE daily_checkins ADD COLUMN IF NOT EXISTS followed_plan BOOLEAN DEFAULT false;

-- 6. RLS policies
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "achievements_select_authenticated"
  ON achievements FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "user_achievements_select_own"
  ON user_achievements FOR SELECT
  TO authenticated
  USING (patient_id IN (
    SELECT p.id FROM patients p
    JOIN profiles pr ON pr.id = p.profile_id
    WHERE pr.user_id = auth.uid()
  ));

CREATE POLICY "user_achievements_insert_own"
  ON user_achievements FOR INSERT
  TO authenticated
  WITH CHECK (patient_id IN (
    SELECT p.id FROM patients p
    JOIN profiles pr ON pr.id = p.profile_id
    WHERE pr.user_id = auth.uid()
  ));

CREATE POLICY "user_achievements_update_own"
  ON user_achievements FOR UPDATE
  TO authenticated
  USING (patient_id IN (
    SELECT p.id FROM patients p
    JOIN profiles pr ON pr.id = p.profile_id
    WHERE pr.user_id = auth.uid()
  ));

CREATE POLICY "referrals_select_own"
  ON referrals FOR SELECT
  TO authenticated
  USING (
    referrer_id IN (SELECT p.id FROM patients p JOIN profiles pr ON pr.id = p.profile_id WHERE pr.user_id = auth.uid())
    OR
    referred_id IN (SELECT p.id FROM patients p JOIN profiles pr ON pr.id = p.profile_id WHERE pr.user_id = auth.uid())
  );

CREATE POLICY "referrals_insert_own"
  ON referrals FOR INSERT
  TO authenticated
  WITH CHECK (
    referred_id IN (SELECT p.id FROM patients p JOIN profiles pr ON pr.id = p.profile_id WHERE pr.user_id = auth.uid())
  );

-- 7. Indexes
CREATE INDEX IF NOT EXISTS idx_user_achievements_patient ON user_achievements(patient_id);
CREATE INDEX IF NOT EXISTS idx_user_achievements_achievement ON user_achievements(achievement_id);
CREATE INDEX IF NOT EXISTS idx_referrals_referrer ON referrals(referrer_id);
CREATE INDEX IF NOT EXISTS idx_referrals_code ON referrals(code);
CREATE INDEX IF NOT EXISTS idx_patients_referral_code ON patients(referral_code);

-- 8. Seed achievements catalog
INSERT INTO achievements (slug, title, description, icon, category, tier, celebration, xp_reward, condition_json, sort_order) VALUES
  ('first_checkin',    'Primeiro Passo',        'Faca seu primeiro check-in',                    'footprints',   'daily',     'bronze', 'toast',      10,   '{"type":"checkin_count","value":1}',     1),
  ('streak_3',         'Fogo Aceso',            '3 dias seguidos de check-in',                   'flame',        'daily',     'bronze', 'toast',      25,   '{"type":"streak","value":3}',           2),
  ('streak_7',         'Semana de Fogo',        '7 dias seguidos de check-in',                   'flame',        'daily',     'silver', 'animated',   75,   '{"type":"streak","value":7}',           3),
  ('streak_30',        'Mes Inabalavel',        '30 dias seguidos de check-in',                  'flame',        'daily',     'gold',   'fullscreen', 300,  '{"type":"streak","value":30}',          4),
  ('streak_90',        'Maquina Imparavel',     '90 dias seguidos de check-in',                  'flame',        'daily',     'gold',   'fullscreen', 1000, '{"type":"streak","value":90}',          5),
  ('hydration_master', 'Hidratacao em Dia',     'Bata meta de agua 7 dias seguidos',             'droplets',     'daily',     'silver', 'animated',   50,   '{"type":"hydration_streak","value":7}', 6),
  ('first_weight',     'Na Balanca',            'Registre seu primeiro peso',                    'scale',        'body',      'bronze', 'toast',      10,   '{"type":"weight_count","value":1}',     7),
  ('lost_1kg',         'Primeiro Quilo',        'Perca 1kg do peso inicial',                     'trending-down','body',      'bronze', 'toast',      50,   '{"type":"weight_loss","value":1}',      8),
  ('lost_5kg',         'Transformacao',         'Perca 5kg do peso inicial',                     'trending-down','body',      'silver', 'animated',   200,  '{"type":"weight_loss","value":5}',      9),
  ('lost_10kg',        'Nova Pessoa',           'Perca 10kg do peso inicial',                    'trending-down','body',      'gold',   'fullscreen', 500,  '{"type":"weight_loss","value":10}',     10),
  ('muscle_gain',      'Massa em Alta',         'Ganhe 1kg de massa muscular',                   'dumbbell',     'body',      'silver', 'animated',   150,  '{"type":"muscle_gain","value":1}',      11),
  ('workouts_10',      '10 Treinos',            'Complete 10 treinos',                           'dumbbell',     'milestone', 'bronze', 'toast',      50,   '{"type":"workout_count","value":10}',   12),
  ('workouts_50',      'Meio Centenario',       'Complete 50 treinos',                           'dumbbell',     'milestone', 'silver', 'animated',   200,  '{"type":"workout_count","value":50}',   13),
  ('workouts_100',     'Centenario',            'Complete 100 treinos',                          'trophy',       'milestone', 'gold',   'fullscreen', 500,  '{"type":"workout_count","value":100}',  14),
  ('meals_logged_7',   'Dieta no Radar',        'Marque "segui o plano" 7 dias no check-in',     'utensils',     'milestone', 'bronze', 'toast',      30,   '{"type":"meals_logged","value":7}',     15),
  ('first_plan',       'Estrategista',          'Crie seu primeiro plano',                       'clipboard',    'milestone', 'bronze', 'toast',      20,   '{"type":"plan_count","value":1}',       16),
  ('first_pro_plan',   'Nivel Pro',             'Receba seu primeiro plano profissional',         'crown',        'milestone', 'silver', 'animated',   100,  '{"type":"pro_plan_count","value":1}',   17),
  ('first_share',      'Influencer Iniciante',  'Compartilhe sua primeira conquista',             'share-2',      'social',    'bronze', 'toast',      15,   '{"type":"share_count","value":1}',      18),
  ('shares_10',        'Voz Ativa',             'Compartilhe 10 conquistas',                     'share-2',      'social',    'silver', 'animated',   75,   '{"type":"share_count","value":10}',     19),
  ('referral_1',       'Embaixador',            '1 amigo cadastrado por indicacao',              'user-plus',    'social',    'silver', 'animated',   100,  '{"type":"referral_count","value":1}',   20),
  ('referral_3',       'Recrutador',            '3 amigos cadastrados',                          'users',        'social',    'silver', 'animated',   200,  '{"type":"referral_count","value":3}',   21),
  ('referral_5',       'Lider da Tribo',        '5 amigos cadastrados',                          'users',        'social',    'gold',   'fullscreen', 500,  '{"type":"referral_count","value":5}',   22),
  ('referral_10',      'Lenda Apex',            '10 amigos cadastrados',                         'crown',        'social',    'gold',   'fullscreen', 1000, '{"type":"referral_count","value":10}',  23);
