-- Templates de refeição e sessão por doctor — reutilizáveis em qualquer plano.

CREATE TABLE IF NOT EXISTS public.meal_templates (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id   uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  name        text NOT NULL,
  meal_type   text NOT NULL,
  payload     jsonb NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS meal_templates_doctor_idx ON public.meal_templates (doctor_id);

ALTER TABLE public.meal_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "meal_templates_doctor_select" ON public.meal_templates;
CREATE POLICY "meal_templates_doctor_select" ON public.meal_templates
  FOR SELECT USING (
    doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "meal_templates_doctor_write" ON public.meal_templates;
CREATE POLICY "meal_templates_doctor_write" ON public.meal_templates
  FOR ALL USING (
    doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
  ) WITH CHECK (
    doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
  );

CREATE TABLE IF NOT EXISTS public.session_templates (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id   uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  name        text NOT NULL,
  payload     jsonb NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS session_templates_doctor_idx ON public.session_templates (doctor_id);

ALTER TABLE public.session_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "session_templates_doctor_select" ON public.session_templates;
CREATE POLICY "session_templates_doctor_select" ON public.session_templates
  FOR SELECT USING (
    doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "session_templates_doctor_write" ON public.session_templates;
CREATE POLICY "session_templates_doctor_write" ON public.session_templates
  FOR ALL USING (
    doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
  ) WITH CHECK (
    doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
  );
