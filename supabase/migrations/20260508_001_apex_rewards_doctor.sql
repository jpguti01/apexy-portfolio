-- ============================================================================
-- Apex Rewards — Programa de fidelidade pro doctor (Sprint 1 / Foundation)
-- ============================================================================
-- Spec: docs/superpowers/specs/2026-05-08-apex-rewards-doctor-program-design.md
--
-- Cria 4 tabelas: saldo, histórico de earnings, histórico de redemptions,
-- e programa de indicação. Sprint 1 = só schema + RLS. Hooks de earning
-- (Sprint 2) e UI de redemption (Sprint 3) virão depois.
--
-- Princípio econômico: 1 pt = R$ 0,05. Ações reduzidas vs design original
-- pra preservar margem (5 pts/consulta vs 10, 300 pts/indicação vs 500, etc).
-- Margem positiva mesmo com Pro doctor de 30 pacientes:
--   45 consultas × 5 pts × 1.5x = 337 pts/mês = R$ 16,87 vs R$ 79 mensalidade.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Saldo + nível atual
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.doctor_rewards (
  doctor_id UUID PRIMARY KEY REFERENCES public.doctors(id) ON DELETE CASCADE,
  total_points INT NOT NULL DEFAULT 0 CHECK (total_points >= 0),
  -- lifetime nunca decrementa, usado pra cálculo de nível
  lifetime_points INT NOT NULL DEFAULT 0 CHECK (lifetime_points >= 0),
  current_level TEXT NOT NULL DEFAULT 'bronze' CHECK (current_level IN ('bronze','prata','ouro','platina')),
  -- código pra programa de indicação. Gerado no insert via slug+suffix.
  referral_code TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_doctor_rewards_referral_code
  ON public.doctor_rewards(referral_code);

ALTER TABLE public.doctor_rewards ENABLE ROW LEVEL SECURITY;

-- Doctor lê o próprio saldo
CREATE POLICY doctor_rewards_select_self ON public.doctor_rewards
  FOR SELECT USING (
    doctor_id IN (
      SELECT d.id FROM public.doctors d
      JOIN public.profiles p ON p.id = d.profile_id
      WHERE p.user_id = auth.uid()
    )
  );

-- Admin lê tudo
CREATE POLICY doctor_rewards_select_admin ON public.doctor_rewards
  FOR SELECT USING (get_my_role() = 'admin');

-- Insert e update só via service-role (server-side trigger / API).
-- Sem políticas FOR INSERT/UPDATE pra usuário comum — bloqueia auto-pontuação.

-- ----------------------------------------------------------------------------
-- 2. Histórico de earnings (audit log de pontos ganhos)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.doctor_rewards_earnings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  -- ações conhecidas — vincula com lib/rewards/actions.ts no app
  action TEXT NOT NULL CHECK (action IN (
    'consultation_paid',
    'marketplace_lead',
    'review_5_star',
    'referral_converted',
    'content_post',
    'streak_30d',
    'monthly_loyalty',
    'onboarding_complete',
    'admin_grant'
  )),
  base_points INT NOT NULL CHECK (base_points >= 0),
  -- multiplicador efetivo no momento da ação (1.0/1.5/2.0)
  multiplier NUMERIC(3,2) NOT NULL DEFAULT 1.0 CHECK (multiplier >= 1.0 AND multiplier <= 5.0),
  effective_points INT NOT NULL CHECK (effective_points >= 0),
  -- FK contextual (appointment_id, patient_id, etc)
  reference_id UUID,
  -- pra debugging e auditoria
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_doctor_rewards_earnings_doctor
  ON public.doctor_rewards_earnings(doctor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_doctor_rewards_earnings_action
  ON public.doctor_rewards_earnings(action, created_at DESC);

ALTER TABLE public.doctor_rewards_earnings ENABLE ROW LEVEL SECURITY;

CREATE POLICY doctor_rewards_earnings_select_self ON public.doctor_rewards_earnings
  FOR SELECT USING (
    doctor_id IN (
      SELECT d.id FROM public.doctors d
      JOIN public.profiles p ON p.id = d.profile_id
      WHERE p.user_id = auth.uid()
    )
  );

CREATE POLICY doctor_rewards_earnings_select_admin ON public.doctor_rewards_earnings
  FOR SELECT USING (get_my_role() = 'admin');

-- ----------------------------------------------------------------------------
-- 3. Histórico de redemptions (audit log de pontos gastos + estado da recompensa)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.doctor_rewards_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  reward TEXT NOT NULL CHECK (reward IN (
    'apex_credits_50',
    'marketplace_boost_7d',
    'upgrade_master_30d',
    'invoice_discount_50',
    'badge_top_nutri',
    'free_month'
  )),
  cost_points INT NOT NULL CHECK (cost_points > 0),
  -- 'active' = aplicado e em uso; 'consumed' = já foi usado/expirou natural;
  -- 'expired' = passou validade sem uso; 'refunded' = admin reverteu
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','consumed','expired','refunded')),
  -- pra recompensas temporárias (boost 7d, master 30d)
  expires_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_doctor_rewards_redemptions_doctor
  ON public.doctor_rewards_redemptions(doctor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_doctor_rewards_redemptions_active
  ON public.doctor_rewards_redemptions(doctor_id, status)
  WHERE status = 'active';

ALTER TABLE public.doctor_rewards_redemptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY doctor_rewards_redemptions_select_self ON public.doctor_rewards_redemptions
  FOR SELECT USING (
    doctor_id IN (
      SELECT d.id FROM public.doctors d
      JOIN public.profiles p ON p.id = d.profile_id
      WHERE p.user_id = auth.uid()
    )
  );

CREATE POLICY doctor_rewards_redemptions_select_admin ON public.doctor_rewards_redemptions
  FOR SELECT USING (get_my_role() = 'admin');

-- ----------------------------------------------------------------------------
-- 4. Programa de indicação (doctor → doctor)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.doctor_referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- quem indicou (precisa de doctor_rewards row pra ter referral_code)
  referrer_doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  -- quem foi indicado (profile, pode ainda não ter row em doctors)
  referred_profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  referral_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','registered','converted','expired')),
  registered_at TIMESTAMPTZ,
  converted_at TIMESTAMPTZ,
  -- recompensa pro indicador (valor + pontos). Reduzido vs design original
  -- pra manter margem positiva: R$30 + 300pts ao invés de R$50 + 500pts.
  reward_credit_brl NUMERIC(10,2) NOT NULL DEFAULT 30.00,
  reward_points INT NOT NULL DEFAULT 300,
  reward_paid BOOLEAN NOT NULL DEFAULT FALSE,
  -- pra auditoria
  ip_hash TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_doctor_referrals_referrer
  ON public.doctor_referrals(referrer_doctor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_doctor_referrals_code
  ON public.doctor_referrals(referral_code);
CREATE INDEX IF NOT EXISTS idx_doctor_referrals_referred_profile
  ON public.doctor_referrals(referred_profile_id)
  WHERE referred_profile_id IS NOT NULL;

ALTER TABLE public.doctor_referrals ENABLE ROW LEVEL SECURITY;

-- Indicador lê suas indicações
CREATE POLICY doctor_referrals_select_referrer ON public.doctor_referrals
  FOR SELECT USING (
    referrer_doctor_id IN (
      SELECT d.id FROM public.doctors d
      JOIN public.profiles p ON p.id = d.profile_id
      WHERE p.user_id = auth.uid()
    )
  );

-- Admin lê tudo
CREATE POLICY doctor_referrals_select_admin ON public.doctor_referrals
  FOR SELECT USING (get_my_role() = 'admin');

-- ----------------------------------------------------------------------------
-- 5. Trigger: atualiza updated_at em cada UPDATE
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_doctor_rewards_updated_at ON public.doctor_rewards;
CREATE TRIGGER trg_doctor_rewards_updated_at
  BEFORE UPDATE ON public.doctor_rewards
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_doctor_rewards_redemptions_updated_at ON public.doctor_rewards_redemptions;
CREATE TRIGGER trg_doctor_rewards_redemptions_updated_at
  BEFORE UPDATE ON public.doctor_rewards_redemptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_doctor_referrals_updated_at ON public.doctor_referrals;
CREATE TRIGGER trg_doctor_referrals_updated_at
  BEFORE UPDATE ON public.doctor_referrals
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. Feature flag (default OFF — programa ainda não lançado oficialmente)
-- ----------------------------------------------------------------------------
INSERT INTO public.feature_flags (key, enabled_globally)
VALUES ('doctor_rewards_enabled', FALSE)
ON CONFLICT (key) DO NOTHING;

COMMENT ON TABLE public.doctor_rewards IS 'Apex Rewards: saldo de pontos, nível e código de indicação por doctor';
COMMENT ON TABLE public.doctor_rewards_earnings IS 'Audit log de pontos ganhos pelo doctor';
COMMENT ON TABLE public.doctor_rewards_redemptions IS 'Audit log de resgates de recompensas';
COMMENT ON TABLE public.doctor_referrals IS 'Programa de indicação doctor → doctor';
