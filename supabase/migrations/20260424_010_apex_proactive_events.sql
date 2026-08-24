-- supabase/migrations/20260424_010_apex_proactive_events.sql
CREATE TABLE IF NOT EXISTS public.apex_proactive_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  trigger_type TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('info','warning','critical','celebration')),
  surface TEXT NOT NULL CHECK (surface IN ('banner','card','toast','drawer_only')),
  channels TEXT[] NOT NULL DEFAULT ARRAY['inapp'],
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  cta_label TEXT,
  cta_href TEXT,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  scheduled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  delivered_at TIMESTAMPTZ,
  seen_at TIMESTAMPTZ,
  dismissed_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','delivered','seen','dismissed','expired')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_apex_events_patient_active
  ON public.apex_proactive_events (patient_id, status)
  WHERE status IN ('pending','delivered','seen');

CREATE INDEX IF NOT EXISTS idx_apex_events_scheduled
  ON public.apex_proactive_events (scheduled_at, status)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_apex_events_trigger_patient_created
  ON public.apex_proactive_events (trigger_type, patient_id, created_at DESC);

ALTER TABLE public.apex_proactive_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "apex_events_patient_select" ON public.apex_proactive_events
  FOR SELECT USING (
    patient_id IN (
      SELECT p.id FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

CREATE POLICY "apex_events_patient_update" ON public.apex_proactive_events
  FOR UPDATE USING (
    patient_id IN (
      SELECT p.id FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  )
  WITH CHECK (true);
