-- supabase/migrations/20260425_005_tokens_engagement.sql

-- 1. Saldo + cache do cap rolling 30d em patients
ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS tokens_balance INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tokens_earned_30d INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tokens_30d_recalc_at TIMESTAMPTZ;

-- 2. Audit log de toda transação (fonte da verdade)
CREATE TABLE IF NOT EXISTS public.token_transactions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id      UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  delta           INT NOT NULL,
  -- positivo = ganho; negativo = gasto; 0 = bloqueado/log (monthly_cap_blocked)
  reason          TEXT NOT NULL CHECK (reason IN (
                    'welcome_bonus',
                    'checkin', 'comment', 'meal_done',
                    'publish_recipe', 'publish_workout',
                    'share_conquest_clicked', 'share_publication_clicked',
                    'publication_saves_10x',
                    'spend_nutri_msg', 'spend_plan_regen', 'spend_photo_meal',
                    'monthly_cap_blocked',
                    'admin_grant', 'admin_revoke'
                  )),
  source_kind     TEXT,
  source_id       UUID,
  meta_json       JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_token_tx_patient_created ON public.token_transactions(patient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_token_tx_reason          ON public.token_transactions(reason);
CREATE INDEX IF NOT EXISTS idx_token_tx_source          ON public.token_transactions(source_kind, source_id);

-- 3. Tracking de cliques externos
CREATE TABLE IF NOT EXISTS public.share_links (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id          UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  surface             TEXT NOT NULL CHECK (surface IN ('achievement','publication','profile')),
  surface_id          UUID,
  owner_ip_hash       TEXT,
  click_count         INT NOT NULL DEFAULT 0,
  unique_click_count  INT NOT NULL DEFAULT 0,
  first_clicked_at    TIMESTAMPTZ,
  credited_at         TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_share_links_patient ON public.share_links(patient_id);
CREATE INDEX IF NOT EXISTS idx_share_links_surface ON public.share_links(surface, surface_id);

CREATE TABLE IF NOT EXISTS public.share_link_clicks (
  share_link_id   UUID NOT NULL REFERENCES public.share_links(id) ON DELETE CASCADE,
  ip_hash         TEXT NOT NULL,
  clicked_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (share_link_id, ip_hash)
);

-- 4. Marcos de grand prize
CREATE TABLE IF NOT EXISTS public.milestone_claims (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id      UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  milestone_code  TEXT NOT NULL CHECK (milestone_code IN (
                    'four_weeks_publishing',
                    'pub_100_saves',
                    'three_active_referrals',
                    'one_pro_referral'
                  )),
  reward_kind     TEXT NOT NULL CHECK (reward_kind IN ('pro_days','marketplace_coupon')),
  reward_value    INT NOT NULL CHECK (reward_value > 0),
  source_id       UUID,
  claimed_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at      TIMESTAMPTZ,
  used_at         TIMESTAMPTZ,
  UNIQUE(patient_id, milestone_code, source_id)
);
CREATE INDEX IF NOT EXISTS idx_milestone_claims_patient ON public.milestone_claims(patient_id, claimed_at DESC);

-- 5. Estender subscription_events.reason com 'reward'
-- (Sprint 2 definiu CHECK constraint; usamos drop + recreate para simplicidade)
ALTER TABLE public.subscription_events DROP CONSTRAINT IF EXISTS subscription_events_reason_check;
ALTER TABLE public.subscription_events
  ADD CONSTRAINT subscription_events_reason_check
  CHECK (reason IN ('signup','upgrade','downgrade','admin_manual','expired','legacy_migration','reward'));

-- 6. RLS
ALTER TABLE public.token_transactions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.share_links         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.share_link_clicks   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.milestone_claims    ENABLE ROW LEVEL SECURITY;

-- Patient lê o próprio
DROP POLICY IF EXISTS "patient reads own tx" ON public.token_transactions;
CREATE POLICY "patient reads own tx" ON public.token_transactions
  FOR SELECT USING (patient_id IN (
    SELECT id FROM public.patients WHERE profile_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  ));
DROP POLICY IF EXISTS "patient reads own share_links" ON public.share_links;
CREATE POLICY "patient reads own share_links" ON public.share_links
  FOR SELECT USING (patient_id IN (
    SELECT id FROM public.patients WHERE profile_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  ));
DROP POLICY IF EXISTS "patient reads own milestones" ON public.milestone_claims;
CREATE POLICY "patient reads own milestones" ON public.milestone_claims
  FOR SELECT USING (patient_id IN (
    SELECT id FROM public.patients WHERE profile_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  ));

-- share_link_clicks: sem políticas anon. RLS habilitado, service role bypass automático.
-- Writes/reads acontecem via service-role client em /api/share/[id]/redirect.

-- Admin lê tudo
DROP POLICY IF EXISTS "admin reads all tx" ON public.token_transactions;
CREATE POLICY "admin reads all tx" ON public.token_transactions
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin'
  ));
DROP POLICY IF EXISTS "admin reads all share_links" ON public.share_links;
CREATE POLICY "admin reads all share_links" ON public.share_links
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin'
  ));
DROP POLICY IF EXISTS "admin reads all milestones" ON public.milestone_claims;
CREATE POLICY "admin reads all milestones" ON public.milestone_claims
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin'
  ));

-- INSERT/UPDATE só via service role (lib do servidor); nada de write client-side direto.

-- 7. GRANTs explícitos (lição da Fase 1 do catálogo — bug 20260424_004)
GRANT SELECT ON public.token_transactions  TO authenticated;
GRANT SELECT ON public.share_links         TO authenticated;
GRANT SELECT ON public.milestone_claims    TO authenticated;
-- Writes happen via service-role client in /api/share/[id]/redirect — no anon access needed.
GRANT SELECT, INSERT ON public.share_link_clicks TO authenticated;
