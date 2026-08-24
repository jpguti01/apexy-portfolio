-- Apex Whisper v1 — Coach por voz em /executar
-- Spec: docs/superpowers/specs/2026-05-29-apex-whisper-v1-design.md
-- Plan: docs/superpowers/plans/2026-05-29-apex-whisper-v1.md
-- Idempotente.

-- 1) profiles: preferências do paciente
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS whisper_enabled boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS whisper_persona_slug text DEFAULT 'apex';

-- Constraint: persona_slug é um dos valores válidos (defensivo; lista hard-coded em src/lib/whisper/personas.ts)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profiles_whisper_persona_slug_check'
  ) THEN
    ALTER TABLE profiles
      ADD CONSTRAINT profiles_whisper_persona_slug_check
      CHECK (whisper_persona_slug IN ('apex', 'carolina', 'rafael', 'julia', 'caio'));
  END IF;
END $$;

-- 2) whisper_utterances_log: histórico/debug/telemetria
CREATE TABLE IF NOT EXISTS whisper_utterances_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  workout_completion_id uuid REFERENCES workout_completions(id) ON DELETE SET NULL,
  context_type text NOT NULL CHECK (context_type IN (
    'workout_start', 'pre_set', 'rest_countdown', 'set_complete', 'workout_end'
  )),
  persona_slug text NOT NULL,
  text text NOT NULL,
  voice_id text NOT NULL,
  generated_ms integer,                -- latência total servidor: LLM + TTS
  played_at timestamptz,                -- quando cliente reportou play
  skipped boolean DEFAULT false,
  error_message text,
  cache_hit boolean DEFAULT false,      -- veio do pre-synth cache?
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS whisper_utterances_log_patient_idx
  ON whisper_utterances_log(patient_id, created_at DESC);

CREATE INDEX IF NOT EXISTS whisper_utterances_log_completion_idx
  ON whisper_utterances_log(workout_completion_id)
  WHERE workout_completion_id IS NOT NULL;

-- 3) RLS
-- Modelo: writes vêm apenas dos endpoints server-side via service_role
-- (que bypassa RLS). authenticated tem SELECT direto pra UI ler histórico.
-- INSERT/UPDATE policies abaixo existem como DEFESA EM PROFUNDIDADE — se
-- algum dia alguém GRANTar INSERT/UPDATE a authenticated (acidente ou
-- mudança futura), o paciente fica restrito a operar nas próprias linhas.
ALTER TABLE whisper_utterances_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "patients_see_own_whisper_log" ON whisper_utterances_log;
CREATE POLICY "patients_see_own_whisper_log"
  ON whisper_utterances_log FOR SELECT
  USING (patient_id = (SELECT id FROM profiles WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "service_role_writes_whisper_log" ON whisper_utterances_log;
CREATE POLICY "patients_insert_own_whisper_log"
  ON whisper_utterances_log FOR INSERT
  WITH CHECK (patient_id = (SELECT id FROM profiles WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "service_role_updates_whisper_log" ON whisper_utterances_log;
DROP POLICY IF EXISTS "patients_update_own_whisper_log" ON whisper_utterances_log;
CREATE POLICY "patients_update_own_whisper_log"
  ON whisper_utterances_log FOR UPDATE
  USING (patient_id = (SELECT id FROM profiles WHERE user_id = auth.uid()))
  WITH CHECK (patient_id = (SELECT id FROM profiles WHERE user_id = auth.uid()));

-- 4) Feature flag (insere se não existe; sem mexer em flags existentes)
INSERT INTO feature_flags (key, enabled_globally, rollout_pct, overrides_profile_ids)
SELECT 'whisper_v1_enabled', false, 0, ARRAY[]::uuid[]
WHERE NOT EXISTS (SELECT 1 FROM feature_flags WHERE key = 'whisper_v1_enabled');

-- 5) Permissões mínimas
-- authenticated: APENAS SELECT (lê histórico próprio via RLS).
-- Writes (INSERT/UPDATE) só pelo backend via service_role, que bypassa RLS
-- e RLS-scoped policies acima funcionam como defesa em profundidade.
REVOKE INSERT, UPDATE, DELETE ON whisper_utterances_log FROM authenticated;
GRANT SELECT ON whisper_utterances_log TO authenticated;
