CREATE TABLE IF NOT EXISTS public.clinic_settings (
  id text PRIMARY KEY DEFAULT 'primary' CHECK (id = 'primary'),
  name text NOT NULL DEFAULT 'Apexy',
  specialty text,
  address text,
  phone text,
  email text,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.clinic_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "clinic_settings_admin_read" ON public.clinic_settings;
CREATE POLICY "clinic_settings_admin_read"
  ON public.clinic_settings FOR SELECT TO authenticated
  USING (public.get_my_role() = 'admin');

DROP POLICY IF EXISTS "clinic_settings_admin_insert" ON public.clinic_settings;
CREATE POLICY "clinic_settings_admin_insert"
  ON public.clinic_settings FOR INSERT TO authenticated
  WITH CHECK (public.get_my_role() = 'admin');

DROP POLICY IF EXISTS "clinic_settings_admin_update" ON public.clinic_settings;
CREATE POLICY "clinic_settings_admin_update"
  ON public.clinic_settings FOR UPDATE TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

GRANT SELECT, INSERT, UPDATE ON public.clinic_settings TO authenticated;

DROP TRIGGER IF EXISTS clinic_settings_touch_updated_at ON public.clinic_settings;
CREATE TRIGGER clinic_settings_touch_updated_at
  BEFORE UPDATE ON public.clinic_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.clinic_settings (id, name)
VALUES ('primary', 'Apexy')
ON CONFLICT (id) DO NOTHING;
