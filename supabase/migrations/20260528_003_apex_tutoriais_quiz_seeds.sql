-- ============================================================
-- Apex Tutoriais — Onda 2: Quiz table + 3 Achievement seeds
-- ============================================================

-- 1. tutorial_quiz_attempts — registra tentativa de quiz pós-completion
CREATE TABLE IF NOT EXISTS public.tutorial_quiz_attempts (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tutorial_id       UUID NOT NULL REFERENCES public.tutorials(id) ON DELETE CASCADE,
  user_profile_id   UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  questions_json    JSONB NOT NULL, -- snapshot do quiz mostrado
  answers_json      JSONB NOT NULL, -- array de índices selecionados
  score             INT NOT NULL CHECK (score >= 0),
  total             INT NOT NULL CHECK (total > 0),
  passed            BOOLEAN NOT NULL,
  token_awarded     INT,
  model_used        TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_tutorial_quiz_tutorial ON public.tutorial_quiz_attempts(tutorial_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tutorial_quiz_user     ON public.tutorial_quiz_attempts(user_profile_id, created_at DESC);

ALTER TABLE public.tutorial_quiz_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "quiz_owner_select" ON public.tutorial_quiz_attempts;
CREATE POLICY "quiz_owner_select" ON public.tutorial_quiz_attempts FOR SELECT TO authenticated
  USING (user_profile_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "quiz_owner_insert" ON public.tutorial_quiz_attempts;
CREATE POLICY "quiz_owner_insert" ON public.tutorial_quiz_attempts FOR INSERT TO authenticated
  WITH CHECK (user_profile_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "quiz_admin_select" ON public.tutorial_quiz_attempts;
CREATE POLICY "quiz_admin_select" ON public.tutorial_quiz_attempts FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin'));

-- 2. token_transactions — adicionar reason 'tutorial_quiz_passed'
ALTER TABLE public.token_transactions DROP CONSTRAINT IF EXISTS token_transactions_reason_check;
ALTER TABLE public.token_transactions ADD CONSTRAINT token_transactions_reason_check
  CHECK (reason IN (
    'welcome_bonus','checkin','comment','meal_done',
    'publish_recipe','publish_workout',
    'share_conquest_clicked','share_publication_clicked',
    'publication_saves_10x',
    'tutorial_watched','tutorial_quiz_passed',
    'spend_nutri_msg','spend_plan_regen','spend_photo_meal',
    'monthly_cap_blocked','admin_grant','admin_revoke'
  ));

-- 3. Achievement seeds — 3 conquistas usando os novos condition_types
INSERT INTO achievements (
  slug, title, description, icon, category, difficulty, celebration,
  xp_reward, condition_json, sort_order, requires_proof, proof_type,
  prerequisite_slug, is_hidden
) VALUES
  (
    'curioso',
    'Curioso',
    'Conclua seu primeiro tutorial Apex Academy',
    'graduation-cap',
    'discovery',
    'facil',
    'toast',
    20,
    '{"type":"tutorial_watched_count","value":1}',
    300,
    false,
    'auto',
    NULL,
    false
  ),
  (
    'aluno_aplicado',
    'Aluno aplicado',
    'Conclua um tutorial criado pelo seu nutricionista ou médico',
    'user-check',
    'coach',
    'normal',
    'animated',
    100,
    '{"type":"tutorial_from_doctor_watched","value":1}',
    301,
    false,
    'auto',
    'curioso',
    false
  ),
  (
    'maratonista_academy',
    'Maratonista Apex',
    'Conclua 10 tutoriais Apex Academy',
    'flame',
    'journey',
    'medio',
    'animated',
    300,
    '{"type":"tutorial_watched_count","value":10}',
    302,
    false,
    'auto',
    'curioso',
    false
  )
ON CONFLICT (slug) DO NOTHING;
