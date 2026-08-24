-- supabase/migrations/20260424_011_apex_proactive_actions.sql
CREATE TABLE IF NOT EXISTS public.apex_proactive_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.apex_proactive_events(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL CHECK (action_type IN ('meal_swap','exercise_swap','intensity_reduce')),
  target_ref TEXT NOT NULL,
  before_json JSONB NOT NULL,
  after_json JSONB NOT NULL,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  undone_at TIMESTAMPTZ,
  undo_deadline TIMESTAMPTZ NOT NULL,
  reason TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_apex_actions_patient_undo_window
  ON public.apex_proactive_actions (patient_id, undo_deadline)
  WHERE undone_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_apex_actions_patient_applied_desc
  ON public.apex_proactive_actions (patient_id, applied_at DESC);

ALTER TABLE public.apex_proactive_actions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "apex_actions_patient_select" ON public.apex_proactive_actions
  FOR SELECT USING (
    patient_id IN (
      SELECT p.id FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

CREATE POLICY "apex_actions_patient_undo" ON public.apex_proactive_actions
  FOR UPDATE USING (
    patient_id IN (
      SELECT p.id FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
    AND undone_at IS NULL
    AND now() < undo_deadline
  )
  WITH CHECK (undone_at IS NOT NULL);
