-- supabase/migrations/20260424_012_apex_delivery_preferences.sql
CREATE TABLE IF NOT EXISTS public.apex_delivery_preferences (
  patient_id UUID PRIMARY KEY REFERENCES public.patients(id) ON DELETE CASCADE,
  inapp_enabled BOOLEAN NOT NULL DEFAULT true,
  email_enabled BOOLEAN NOT NULL DEFAULT true,
  whatsapp_enabled BOOLEAN NOT NULL DEFAULT true,
  quiet_hours_start TIME NOT NULL DEFAULT '22:00',
  quiet_hours_end TIME NOT NULL DEFAULT '07:00',
  timezone TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.apex_delivery_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "apex_prefs_patient_all" ON public.apex_delivery_preferences
  FOR ALL USING (
    patient_id IN (
      SELECT p.id FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  )
  WITH CHECK (
    patient_id IN (
      SELECT p.id FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );
