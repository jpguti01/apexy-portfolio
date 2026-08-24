-- 1. Datas de assinatura em doctors (subscription_tier já existe via 20260430_x)
ALTER TABLE public.doctors
  ADD COLUMN IF NOT EXISTS subscription_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS subscription_expires_at timestamptz;

-- 2. Auditoria de mudanças de tier (espelha public.subscription_events)
CREATE TABLE IF NOT EXISTS public.doctor_subscription_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  from_tier text,
  to_tier text NOT NULL,
  reason text NOT NULL
    CHECK (reason IN ('signup','upgrade','downgrade','admin_manual','expired','legacy_migration')),
  actor_profile_id uuid REFERENCES public.profiles(id),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS doctor_subscription_events_doctor_id_idx
  ON public.doctor_subscription_events (doctor_id, created_at DESC);

ALTER TABLE public.doctor_subscription_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "doctor reads own events" ON public.doctor_subscription_events;
CREATE POLICY "doctor reads own events" ON public.doctor_subscription_events
  FOR SELECT USING (doctor_id IN (
    SELECT id FROM public.doctors WHERE profile_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  ));

DROP POLICY IF EXISTS "admin reads all doctor events" ON public.doctor_subscription_events;
CREATE POLICY "admin reads all doctor events" ON public.doctor_subscription_events
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));
