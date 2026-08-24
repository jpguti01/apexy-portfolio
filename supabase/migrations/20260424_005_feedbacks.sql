-- ============================================================
-- MIGRATION — feedbacks (feedback livre do paciente sobre a plataforma)
-- Aditivo: tabela nova, sem ALTER em existentes
-- ============================================================

CREATE TABLE IF NOT EXISTS public.feedbacks (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  profile_id  UUID REFERENCES public.profiles(id) ON DELETE SET NULL,

  rating      SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  category    TEXT NOT NULL DEFAULT 'geral'
                CHECK (category IN ('geral','bug','sugestao','elogio')),
  message     TEXT NOT NULL CHECK (length(message) BETWEEN 1 AND 2000),
  improvement TEXT CHECK (improvement IS NULL OR length(improvement) <= 2000),

  context     JSONB,
  status      TEXT NOT NULL DEFAULT 'new'
                CHECK (status IN ('new','reviewed','archived')),

  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_feedbacks_user_created
  ON public.feedbacks(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_feedbacks_status_created
  ON public.feedbacks(status, created_at DESC);

-- ============================================================
-- RLS
-- ============================================================
ALTER TABLE public.feedbacks ENABLE ROW LEVEL SECURITY;

-- SELECT: usuário vê os próprios; admin vê todos
CREATE POLICY "feedbacks_select" ON public.feedbacks
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.get_my_role() = 'admin'
  );

-- INSERT: usuário só pode inserir os próprios
CREATE POLICY "feedbacks_insert" ON public.feedbacks
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- UPDATE: apenas admin (marca como reviewed/archived)
CREATE POLICY "feedbacks_update_admin" ON public.feedbacks
  FOR UPDATE USING (public.get_my_role() = 'admin');

-- DELETE: apenas admin
CREATE POLICY "feedbacks_delete_admin" ON public.feedbacks
  FOR DELETE USING (public.get_my_role() = 'admin');
