-- supabase/migrations/20260506_007_matchmaking.sql
-- ============================================================
-- MIGRATION 007 — Marketplace M6: matchmaking IA
-- ============================================================

CREATE TABLE IF NOT EXISTS public.matchmaking_briefs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  /** patient_id se logado, NULL se anônimo (anon_session_id obrigatório nesse caso). */
  patient_id      UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  anon_session_id TEXT,
  specialty       TEXT NOT NULL CHECK (specialty IN ('nutricionista','personal_trainer','medico','psicologo','fisioterapeuta')),
  goal            TEXT NOT NULL CHECK (char_length(goal) BETWEEN 5 AND 500),
  restrictions    TEXT CHECK (restrictions IS NULL OR char_length(restrictions) <= 1000),
  preferences     TEXT CHECK (preferences IS NULL OR char_length(preferences) <= 500),
  city            TEXT,
  consultation_mode TEXT CHECK (consultation_mode IS NULL OR consultation_mode IN ('online','presencial','any')),
  budget_max_cents INT CHECK (budget_max_cents IS NULL OR budget_max_cents >= 0),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (patient_id IS NOT NULL OR anon_session_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_briefs_patient ON public.matchmaking_briefs(patient_id) WHERE patient_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_briefs_session ON public.matchmaking_briefs(anon_session_id) WHERE anon_session_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_briefs_specialty_recent ON public.matchmaking_briefs(specialty, created_at DESC);

CREATE TABLE IF NOT EXISTS public.matchmaking_matches (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brief_id    UUID NOT NULL REFERENCES public.matchmaking_briefs(id) ON DELETE CASCADE,
  doctor_id   UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  score       INT NOT NULL CHECK (score BETWEEN 0 AND 100),
  rank        INT NOT NULL CHECK (rank BETWEEN 1 AND 50),
  reason      TEXT NOT NULL CHECK (char_length(reason) <= 500),
  viewed_at   TIMESTAMPTZ,
  contacted_at TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (brief_id, doctor_id)
);

CREATE INDEX IF NOT EXISTS idx_matches_brief ON public.matchmaking_matches(brief_id, rank);
CREATE INDEX IF NOT EXISTS idx_matches_doctor_recent ON public.matchmaking_matches(doctor_id, created_at DESC);

ALTER TABLE public.matchmaking_briefs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matchmaking_matches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "briefs_insert_anyone" ON public.matchmaking_briefs;
DROP POLICY IF EXISTS "briefs_select_owner" ON public.matchmaking_briefs;

CREATE POLICY "briefs_insert_anyone" ON public.matchmaking_briefs
  FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY "briefs_select_owner" ON public.matchmaking_briefs
  FOR SELECT TO authenticated
  USING (
    patient_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
  );

-- Matches: insert via service_role (bypass RLS no endpoint).
DROP POLICY IF EXISTS "matches_select_brief_owner_or_doctor" ON public.matchmaking_matches;

CREATE POLICY "matches_select_brief_owner_or_doctor" ON public.matchmaking_matches
  FOR SELECT TO authenticated
  USING (
    -- Doctor sees matches pra ele
    doctor_id IN (
      SELECT d.id FROM public.doctors d
      JOIN public.profiles p ON p.id = d.profile_id
      WHERE p.user_id = auth.uid()
    )
    OR
    -- Patient sees matches dos próprios briefs
    brief_id IN (
      SELECT b.id FROM public.matchmaking_briefs b
      WHERE b.patient_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
    )
  );

GRANT INSERT ON public.matchmaking_briefs TO anon, authenticated;
GRANT SELECT ON public.matchmaking_briefs TO authenticated;
GRANT SELECT ON public.matchmaking_matches TO authenticated;
