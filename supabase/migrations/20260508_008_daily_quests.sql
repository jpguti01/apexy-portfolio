-- ============================================================================
-- Daily Quests — Plano 5D-1 (categoria D do power features)
-- ============================================================================
-- Spec: docs/superpowers/specs/2026-05-08-hoje-power-features-design.md
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.quest_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL CHECK (char_length(title) >= 3 AND char_length(title) <= 80),
  description TEXT NOT NULL CHECK (char_length(description) <= 200),
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy','medium','hard')),
  reward_tokens INT NOT NULL CHECK (reward_tokens > 0 AND reward_tokens <= 50),
  category TEXT NOT NULL CHECK (category IN ('hydration','training','meal','checkin','streak','multi')),
  completion_check JSONB NOT NULL,
  tier_floor TEXT NOT NULL DEFAULT 'free' CHECK (tier_floor IN ('free','pro','master')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quest_templates_active
  ON public.quest_templates(is_active, tier_floor) WHERE is_active = TRUE;

ALTER TABLE public.quest_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY quest_templates_select_authenticated ON public.quest_templates
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE TABLE IF NOT EXISTS public.daily_quests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  template_id UUID REFERENCES public.quest_templates(id) ON DELETE SET NULL,
  ai_title TEXT,
  ai_description TEXT,
  ai_completion_check JSONB,
  reward_tokens INT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','completed','skipped','expired')),
  completed_at TIMESTAMPTZ,
  skipped_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (patient_id, date),
  CHECK (template_id IS NOT NULL OR (ai_title IS NOT NULL AND ai_description IS NOT NULL AND ai_completion_check IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS idx_daily_quests_patient_date
  ON public.daily_quests(patient_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_daily_quests_pending
  ON public.daily_quests(patient_id, status) WHERE status = 'pending';

ALTER TABLE public.daily_quests ENABLE ROW LEVEL SECURITY;

CREATE POLICY daily_quests_select_self ON public.daily_quests
  FOR SELECT USING (
    patient_id IN (
      SELECT pa.id FROM public.patients pa
      JOIN public.profiles pr ON pr.id = pa.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

CREATE POLICY daily_quests_update_self_skip ON public.daily_quests
  FOR UPDATE USING (
    patient_id IN (
      SELECT pa.id FROM public.patients pa
      JOIN public.profiles pr ON pr.id = pa.profile_id
      WHERE pr.user_id = auth.uid()
    )
  )
  WITH CHECK (status IN ('skipped', 'pending'));

CREATE POLICY daily_quests_select_admin ON public.daily_quests
  FOR SELECT USING (get_my_role() = 'admin');
