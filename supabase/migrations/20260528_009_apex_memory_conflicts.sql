-- ============================================================
-- Apex Memory Conflict Resolver — audit log
-- Quando Haiku detecta contradição entre nova memory extraida e
-- memory existente, auto-archive a antiga e registra resolução
-- pra doctor poder auditar / reverter.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.apex_memory_conflicts (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id            UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id             UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  archived_memory_id    UUID NOT NULL REFERENCES public.apex_patient_memory(id) ON DELETE CASCADE,
  new_memory_id         UUID NOT NULL REFERENCES public.apex_patient_memory(id) ON DELETE CASCADE,
  resolution_kind       TEXT NOT NULL CHECK (resolution_kind IN ('contradiction','update','superseded')),
  reason                TEXT NOT NULL,
  resolver_confidence   NUMERIC(3,2) CHECK (resolver_confidence BETWEEN 0 AND 1),
  resolver_model        TEXT,
  reverted_at           TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS apex_memory_conflicts_patient_idx
  ON public.apex_memory_conflicts (patient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS apex_memory_conflicts_doctor_idx
  ON public.apex_memory_conflicts (doctor_id, created_at DESC)
  WHERE reverted_at IS NULL;

ALTER TABLE public.apex_memory_conflicts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "conflicts_doctor_select" ON public.apex_memory_conflicts;
CREATE POLICY "conflicts_doctor_select" ON public.apex_memory_conflicts FOR SELECT TO authenticated
  USING (doctor_id IN (
    SELECT d.id FROM public.doctors d
    JOIN public.profiles p ON p.id = d.profile_id
    WHERE p.user_id = (SELECT auth.uid())
  ) OR EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = (SELECT auth.uid()) AND role = 'admin'
  ));

DROP POLICY IF EXISTS "conflicts_doctor_update" ON public.apex_memory_conflicts;
CREATE POLICY "conflicts_doctor_update" ON public.apex_memory_conflicts FOR UPDATE TO authenticated
  USING (doctor_id IN (
    SELECT d.id FROM public.doctors d
    JOIN public.profiles p ON p.id = d.profile_id
    WHERE p.user_id = (SELECT auth.uid())
  ))
  WITH CHECK (doctor_id IN (
    SELECT d.id FROM public.doctors d
    JOIN public.profiles p ON p.id = d.profile_id
    WHERE p.user_id = (SELECT auth.uid())
  ));
