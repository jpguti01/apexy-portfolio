-- Body Photos 360° — bucket privado + table RLS hardening (idempotent).
-- A tabela `progress_photos` já existe em produção mas a migration original não
-- foi trackada localmente. Esta migration codifica o estado esperado e garante
-- RLS + bucket de storage compatíveis com o fluxo de upload do paciente.

-- =============================================================================
-- TABLE: garante que existe (no-op se já existe)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.progress_photos (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id  uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  image_url   text NOT NULL,
  taken_at    date NOT NULL DEFAULT (now() AT TIME ZONE 'America/Sao_Paulo')::date,
  angle       text NOT NULL DEFAULT 'front'
              CHECK (angle IN ('front', 'side', 'back', 'other')),
  weight_kg   numeric(5,2),
  notes       text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- Índice por paciente + data (lookup mais comum)
CREATE INDEX IF NOT EXISTS progress_photos_patient_taken_at_idx
  ON public.progress_photos(patient_id, taken_at DESC);

-- =============================================================================
-- RLS na tabela
-- =============================================================================
ALTER TABLE public.progress_photos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "progress_photos_patient_select" ON public.progress_photos;
DROP POLICY IF EXISTS "progress_photos_patient_insert" ON public.progress_photos;
DROP POLICY IF EXISTS "progress_photos_patient_update" ON public.progress_photos;
DROP POLICY IF EXISTS "progress_photos_patient_delete" ON public.progress_photos;
DROP POLICY IF EXISTS "progress_photos_doctor_select"  ON public.progress_photos;

CREATE POLICY "progress_photos_patient_select" ON public.progress_photos
  FOR SELECT TO authenticated
  USING (patient_id = public.get_my_patient_id());

CREATE POLICY "progress_photos_patient_insert" ON public.progress_photos
  FOR INSERT TO authenticated
  WITH CHECK (patient_id = public.get_my_patient_id());

CREATE POLICY "progress_photos_patient_update" ON public.progress_photos
  FOR UPDATE TO authenticated
  USING (patient_id = public.get_my_patient_id())
  WITH CHECK (patient_id = public.get_my_patient_id());

CREATE POLICY "progress_photos_patient_delete" ON public.progress_photos
  FOR DELETE TO authenticated
  USING (patient_id = public.get_my_patient_id());

-- Doctor / admin: leitura de qualquer paciente (mesma postura de food_logs)
CREATE POLICY "progress_photos_doctor_select" ON public.progress_photos
  FOR SELECT TO authenticated
  USING (public.get_my_role() IN ('admin', 'doctor'));

-- =============================================================================
-- STORAGE: bucket body-photos
-- =============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'body-photos',
  'body-photos',
  false,
  5242880, -- 5MB (fotos de corpo são maiores que de pratos)
  ARRAY['image/jpeg', 'image/webp', 'image/png']
)
ON CONFLICT (id) DO UPDATE SET
  public           = EXCLUDED.public,
  file_size_limit  = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Path: {patient_id}/{filename}. Foldername(name)[1] = patient_id.
DROP POLICY IF EXISTS "body_photos_patient_read"   ON storage.objects;
DROP POLICY IF EXISTS "body_photos_patient_insert" ON storage.objects;
DROP POLICY IF EXISTS "body_photos_patient_delete" ON storage.objects;
DROP POLICY IF EXISTS "body_photos_doctor_read"    ON storage.objects;

CREATE POLICY "body_photos_patient_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'body-photos'
    AND (storage.foldername(name))[1] = public.get_my_patient_id()::text
  );

CREATE POLICY "body_photos_patient_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'body-photos'
    AND (storage.foldername(name))[1] = public.get_my_patient_id()::text
  );

CREATE POLICY "body_photos_patient_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'body-photos'
    AND (storage.foldername(name))[1] = public.get_my_patient_id()::text
  );

CREATE POLICY "body_photos_doctor_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'body-photos'
    AND public.get_my_role() IN ('admin', 'doctor')
  );
