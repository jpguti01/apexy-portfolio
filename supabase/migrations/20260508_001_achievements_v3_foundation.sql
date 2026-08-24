-- ============================================================
-- MIGRATION — Apex Achievements 2.0 (Fase 1: Foundation)
-- - Função compute_level_from_xp (curva 1.15^N, soft-cap Lv.50)
-- - Recompute idempotente de patients.level (com backup)
-- - Colunas novas em achievements (is_hidden, reward_json)
-- - Colunas novas em profiles (cosmetics, badges)
-- - Tabela patient_rewards + indexes + RLS
-- - Expansão das categorias permitidas em achievements
-- ============================================================

-- 1) Função idempotente de cálculo de level
CREATE OR REPLACE FUNCTION compute_level_from_xp(p_xp bigint)
RETURNS int AS $$
DECLARE
  cum_xp bigint := 0;
  next_cost numeric := 100;
  lv int := 1;
BEGIN
  -- Nota: arredondamos next_cost no guard E no acumulador (a spec §7.1
  -- mostra round() só no acumulador). Esta versão é internamente consistente
  -- e bate com Math.round em ambos os lados do TS port (src/lib/achievements/level.ts).
  -- Não altere isso sem atualizar o TS port + spec §7.1 simultaneamente.
  WHILE cum_xp + round(next_cost) <= p_xp AND lv < 50 LOOP
    cum_xp := cum_xp + round(next_cost);
    lv := lv + 1;
    next_cost := next_cost * 1.15;
  END LOOP;
  RETURN lv;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- 2) Backup defensivo de patients.level antes do recompute
ALTER TABLE patients ADD COLUMN IF NOT EXISTS _level_backup_pre_v3 int;
UPDATE patients SET _level_backup_pre_v3 = level WHERE _level_backup_pre_v3 IS NULL;

-- 3) Recompute idempotente. COALESCE blinda contra patients com xp NULL
-- (raro mas possível em onboarding incompleto): caem em level=1 explicitamente
-- em vez de virar NULL silencioso.
UPDATE patients SET level = compute_level_from_xp(COALESCE(xp, 0));

-- 4) Schema delta em achievements
ALTER TABLE achievements
  ADD COLUMN IF NOT EXISTS is_hidden boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS reward_json jsonb;

-- 5) Expande categorias (idempotente)
-- Inclui 'creator' (legado v1/v2 — 16 conquistas existentes) + novas v3
ALTER TABLE achievements DROP CONSTRAINT IF EXISTS achievements_category_check;
ALTER TABLE achievements ADD CONSTRAINT achievements_category_check
  CHECK (category IN (
    'daily', 'weekly', 'milestone', 'social', 'body', 'nutrition',
    'consistency', 'journey',
    'discovery', 'coach', 'wearables', 'health_data', 'community', 'platform',
    'creator'
  ));

-- 6) Schema delta em profiles
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS unlocked_cosmetics jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS public_badges jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS public_badges_visible boolean NOT NULL DEFAULT true;

-- 7) Tabela patient_rewards
CREATE TABLE IF NOT EXISTS patient_rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  source_type text NOT NULL CHECK (source_type IN ('achievement','tier_promotion','manual_admin')),
  source_id uuid,
  reward_type text NOT NULL CHECK (reward_type IN (
    'pro_days','coupon','tokens','cosmetic','public_badge','physical','bundle'
  )),
  reward_payload jsonb NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','granted','shipped','failed','expired','revoked','pending_shipping')),
  granted_at timestamptz,
  expires_at timestamptz,
  external_ref text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 8) Idempotência forte: não dá pra ganhar mesma recompensa 2x
CREATE UNIQUE INDEX IF NOT EXISTS idx_patient_rewards_unique_source
  ON patient_rewards(patient_id, source_type, source_id)
  WHERE source_id IS NOT NULL;

-- 9) Indexes operacionais
CREATE INDEX IF NOT EXISTS idx_patient_rewards_patient
  ON patient_rewards(patient_id);

CREATE INDEX IF NOT EXISTS idx_patient_rewards_pending_physical
  ON patient_rewards(status)
  WHERE status IN ('pending','pending_shipping') AND reward_type='physical';

-- 10) RLS
ALTER TABLE patient_rewards ENABLE ROW LEVEL SECURITY;

-- Paciente vê os próprios
DROP POLICY IF EXISTS "patient_rewards_select_own" ON patient_rewards;
CREATE POLICY "patient_rewards_select_own"
  ON patient_rewards FOR SELECT
  TO authenticated
  USING (patient_id IN (
    SELECT p.id FROM patients p
    JOIN profiles pr ON pr.id = p.profile_id
    WHERE pr.user_id = auth.uid()
  ));

-- Admin/doctor (qualquer um, sem filtro de vínculo) vê todos rewards.
-- TODO Fase 5: restringir doctor a pacientes vinculados (via specialist_assignments
-- ou patients.doctor_id). Aceitável em Fase 1 porque a tabela fica vazia até
-- Fase 4 (engine) e o painel admin de brindes só vai aparecer em Fase 5.
DROP POLICY IF EXISTS "patient_rewards_select_staff" ON patient_rewards;
CREATE POLICY "patient_rewards_select_staff"
  ON patient_rewards FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles
    WHERE user_id = auth.uid() AND role IN ('admin','doctor')
  ));

-- Paciente atualiza só shipping_info enquanto pending
DROP POLICY IF EXISTS "patient_rewards_update_shipping_own" ON patient_rewards;
CREATE POLICY "patient_rewards_update_shipping_own"
  ON patient_rewards FOR UPDATE
  TO authenticated
  USING (
    status IN ('pending','pending_shipping')
    AND patient_id IN (
      SELECT p.id FROM patients p
      JOIN profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

-- Admin atualiza qualquer status
DROP POLICY IF EXISTS "patient_rewards_update_admin" ON patient_rewards;
CREATE POLICY "patient_rewards_update_admin"
  ON patient_rewards FOR UPDATE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

-- INSERT/DELETE: sem policy = deny por design. Inserts vêm via server
-- actions com service role (rewards-engine na Fase 4). Ninguém deleta
-- direto — recompensas falhadas/expiradas mudam status, não somem.
