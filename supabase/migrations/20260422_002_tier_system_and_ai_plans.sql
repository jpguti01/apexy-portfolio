-- 1. Tier + dados fisiológicos em patients
ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS subscription_tier text
    NOT NULL DEFAULT 'free'
    CHECK (subscription_tier IN ('free', 'pro', 'master')),
  ADD COLUMN IF NOT EXISTS subscription_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS subscription_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS onboarding_completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS sex text
    CHECK (sex IN ('male', 'female', 'unspecified')),
  ADD COLUMN IF NOT EXISTS current_weight_kg numeric(5,2)
    CHECK (current_weight_kg > 0 AND current_weight_kg < 500),
  ADD COLUMN IF NOT EXISTS activity_level text
    CHECK (activity_level IN ('sedentary','light','moderate','intense','athlete')),
  ADD COLUMN IF NOT EXISTS somatotype text
    CHECK (somatotype IN ('ectomorph','mesomorph','endomorph')),
  ADD COLUMN IF NOT EXISTS nutrition_goal text
    CHECK (nutrition_goal IN ('cutting','bulking','maintenance','recomposition')),
  ADD COLUMN IF NOT EXISTS dietary_restrictions text[] NOT NULL DEFAULT '{}';

-- 2. Source + metadata em nutrition_plans
ALTER TABLE public.nutrition_plans
  ADD COLUMN IF NOT EXISTS source text
    NOT NULL DEFAULT 'specialist'
    CHECK (source IN ('ai', 'specialist')),
  ADD COLUMN IF NOT EXISTS generated_at timestamptz,
  ADD COLUMN IF NOT EXISTS ai_generation_params jsonb,
  ADD COLUMN IF NOT EXISTS ai_prompt_version text;

CREATE INDEX IF NOT EXISTS idx_nutrition_plans_patient_active
  ON public.nutrition_plans (patient_id, source, generated_at DESC);

-- 3. Backfill: pacientes legados viram master
UPDATE public.patients
  SET subscription_tier = 'master',
      subscription_started_at = created_at
  WHERE subscription_tier = 'free'
    AND created_at < now();

-- 4. Auditoria de mudanças de tier
CREATE TABLE IF NOT EXISTS public.subscription_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  from_tier text,
  to_tier text NOT NULL,
  reason text NOT NULL
    CHECK (reason IN ('signup','upgrade','downgrade','admin_manual','expired','legacy_migration')),
  actor_profile_id uuid REFERENCES public.profiles(id),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.subscription_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "patient reads own events" ON public.subscription_events;
CREATE POLICY "patient reads own events" ON public.subscription_events
  FOR SELECT USING (patient_id IN (
    SELECT id FROM public.patients WHERE profile_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  ));
DROP POLICY IF EXISTS "admin reads all events" ON public.subscription_events;
CREATE POLICY "admin reads all events" ON public.subscription_events
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

-- Registro retroativo da migração legacy
INSERT INTO public.subscription_events (patient_id, from_tier, to_tier, reason, notes)
  SELECT id, 'free', 'master', 'legacy_migration',
         'Migrado automaticamente na aplicação do Sprint 2 (pacientes pré-existentes)'
  FROM public.patients
  WHERE subscription_tier = 'master'
    AND created_at < now()
    AND NOT EXISTS (
      SELECT 1 FROM public.subscription_events
      WHERE subscription_events.patient_id = patients.id
        AND subscription_events.reason = 'legacy_migration'
    );

-- 5. Rate limit do Nutri chat (Free: 10 msg/dia)
CREATE TABLE IF NOT EXISTS public.nutri_chat_usage (
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  date date NOT NULL,
  message_count int NOT NULL DEFAULT 0,
  PRIMARY KEY (patient_id, date)
);

ALTER TABLE public.nutri_chat_usage ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "patient reads own usage" ON public.nutri_chat_usage;
CREATE POLICY "patient reads own usage" ON public.nutri_chat_usage
  FOR SELECT USING (patient_id IN (
    SELECT id FROM public.patients WHERE profile_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  ));

-- 6. Debug de falhas de geração IA
CREATE TABLE IF NOT EXISTS public.ai_plan_errors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid REFERENCES public.patients(id) ON DELETE CASCADE,
  prompt_version text,
  error_kind text NOT NULL
    CHECK (error_kind IN ('timeout','invalid_json','zod_failed','api_error','rate_limited','unknown')),
  error_message text,
  raw_response text,
  tokens_in int,
  tokens_out int,
  latency_ms int,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_plan_errors ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "admin reads all ai errors" ON public.ai_plan_errors;
CREATE POLICY "admin reads all ai errors" ON public.ai_plan_errors
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

-- 7. Analytics events (conditional — only if doesn't exist)
CREATE TABLE IF NOT EXISTS public.analytics_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid REFERENCES public.patients(id) ON DELETE SET NULL,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  event_name text NOT NULL,
  props_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_event_created
  ON public.analytics_events (event_name, created_at DESC);

ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "admin reads all analytics" ON public.analytics_events;
CREATE POLICY "admin reads all analytics" ON public.analytics_events
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));
