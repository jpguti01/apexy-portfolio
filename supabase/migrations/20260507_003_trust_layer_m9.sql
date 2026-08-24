-- ============================================================
-- Trust Layer M9 — sistema de níveis Bronze/Prata/Ouro para doctor
-- ============================================================

-- 1. Extensão de doctors
ALTER TABLE public.doctors
  ADD COLUMN IF NOT EXISTS trust_tier text NOT NULL DEFAULT 'unranked'
    CHECK (trust_tier IN ('unranked', 'bronze', 'silver', 'gold')),
  ADD COLUMN IF NOT EXISTS trust_tier_calculated_at timestamptz,
  ADD COLUMN IF NOT EXISTS trust_score_snapshot jsonb,
  ADD COLUMN IF NOT EXISTS trust_evaluation_fail_streak int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS trust_tier_celebration_shown_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_doctors_trust_tier
  ON public.doctors (trust_tier) WHERE trust_tier != 'unranked';

-- 2. Histórico de transições
CREATE TABLE IF NOT EXISTS public.doctor_trust_tier_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  from_tier text NOT NULL CHECK (from_tier IN ('unranked','bronze','silver','gold')),
  to_tier text NOT NULL CHECK (to_tier IN ('unranked','bronze','silver','gold')),
  reason text NOT NULL,
  snapshot jsonb NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now(),
  changed_by_profile_id uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS idx_doctor_trust_tier_history_doctor_changed
  ON public.doctor_trust_tier_history (doctor_id, changed_at DESC);

-- 3. RLS
ALTER TABLE public.doctor_trust_tier_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "doctor_trust_tier_history_select_self_or_admin"
  ON public.doctor_trust_tier_history;
CREATE POLICY "doctor_trust_tier_history_select_self_or_admin"
  ON public.doctor_trust_tier_history
  FOR SELECT TO authenticated
  USING (
    doctor_id IN (
      SELECT d.id FROM public.doctors d
      JOIN public.profiles p ON p.id = d.profile_id
      WHERE p.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

DROP POLICY IF EXISTS "doctor_trust_tier_history_insert_admin_only"
  ON public.doctor_trust_tier_history;
CREATE POLICY "doctor_trust_tier_history_insert_admin_only"
  ON public.doctor_trust_tier_history
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );
-- UPDATE e DELETE intencionalmente sem policy — histórico é imutável;
-- apenas service-role (cron/admin API) pode escrever (service-role bypassa RLS).

-- 4. Flag para gating do critério "tutoriais essenciais"
-- NOTE: tabela feature_flags usa coluna `enabled_globally` (não `enabled`)
INSERT INTO public.feature_flags (key, enabled_globally, rollout_pct)
VALUES ('tutorials_required_for_bronze', false, 0)
ON CONFLICT (key) DO NOTHING;
