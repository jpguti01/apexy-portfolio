-- supabase/migrations/20260506_008_tbyb.sql
-- ============================================================
-- MIGRATION 008 — Marketplace M7: Try-before-you-buy
-- ============================================================

CREATE TABLE IF NOT EXISTS public.tbyb_sessions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brief_id        UUID REFERENCES public.matchmaking_briefs(id) ON DELETE SET NULL,
  doctor_id       UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  patient_id      UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  anon_session_id TEXT,
  status          TEXT NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active','review','approved','rejected','expired')),
  started_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  message_count   INT NOT NULL DEFAULT 0,
  max_messages    INT NOT NULL DEFAULT 10,
  max_duration_min INT NOT NULL DEFAULT 15,
  summary         TEXT CHECK (summary IS NULL OR char_length(summary) <= 2000),
  reviewed_at     TIMESTAMPTZ,
  CHECK (patient_id IS NOT NULL OR anon_session_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_tbyb_sessions_doctor_status
  ON public.tbyb_sessions(doctor_id, status, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_tbyb_sessions_patient
  ON public.tbyb_sessions(patient_id) WHERE patient_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tbyb_sessions_session
  ON public.tbyb_sessions(anon_session_id) WHERE anon_session_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.tbyb_messages (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id  UUID NOT NULL REFERENCES public.tbyb_sessions(id) ON DELETE CASCADE,
  role        TEXT NOT NULL CHECK (role IN ('patient','apex','system')),
  content     TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 4000),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tbyb_messages_session
  ON public.tbyb_messages(session_id, created_at);

CREATE TABLE IF NOT EXISTS public.tbyb_outcomes (
  session_id     UUID PRIMARY KEY REFERENCES public.tbyb_sessions(id) ON DELETE CASCADE,
  decision       TEXT NOT NULL CHECK (decision IN ('approved','rejected')),
  doctor_note    TEXT CHECK (doctor_note IS NULL OR char_length(doctor_note) <= 1000),
  decided_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.tbyb_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tbyb_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tbyb_outcomes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "tbyb_sessions_select_owner_or_doctor" ON public.tbyb_sessions;
DROP POLICY IF EXISTS "tbyb_messages_select_session_owner" ON public.tbyb_messages;
DROP POLICY IF EXISTS "tbyb_outcomes_select_session_owner" ON public.tbyb_outcomes;

CREATE POLICY "tbyb_sessions_select_owner_or_doctor" ON public.tbyb_sessions
  FOR SELECT TO authenticated
  USING (
    patient_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
    OR doctor_id IN (
      SELECT d.id FROM public.doctors d
      JOIN public.profiles p ON p.id = d.profile_id
      WHERE p.user_id = auth.uid()
    )
  );

-- Anon precisa ler própria session via anon_session_id (gerado client-side)
-- Mas anon não pode auth.uid() — fica no service_role pelos endpoints

CREATE POLICY "tbyb_messages_select_session_owner" ON public.tbyb_messages
  FOR SELECT TO authenticated
  USING (
    session_id IN (
      SELECT id FROM public.tbyb_sessions
      WHERE patient_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
        OR doctor_id IN (
          SELECT d.id FROM public.doctors d
          JOIN public.profiles p ON p.id = d.profile_id
          WHERE p.user_id = auth.uid()
        )
    )
  );

CREATE POLICY "tbyb_outcomes_select_session_owner" ON public.tbyb_outcomes
  FOR SELECT TO authenticated
  USING (
    session_id IN (
      SELECT id FROM public.tbyb_sessions
      WHERE patient_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
        OR doctor_id IN (
          SELECT d.id FROM public.doctors d
          JOIN public.profiles p ON p.id = d.profile_id
          WHERE p.user_id = auth.uid()
        )
    )
  );

GRANT SELECT ON public.tbyb_sessions TO authenticated;
GRANT SELECT ON public.tbyb_messages TO authenticated;
GRANT SELECT ON public.tbyb_outcomes TO authenticated;
