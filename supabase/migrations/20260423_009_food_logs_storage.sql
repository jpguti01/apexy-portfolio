-- Bucket privado meal-photos. Padrão de path: {patient_id}/{food_log_id}.jpg
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'meal-photos',
  'meal-photos',
  false,
  2097152,
  ARRAY['image/jpeg','image/webp','image/png']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "meal_photos_patient_read"   ON storage.objects;
DROP POLICY IF EXISTS "meal_photos_patient_insert" ON storage.objects;
DROP POLICY IF EXISTS "meal_photos_patient_delete" ON storage.objects;
DROP POLICY IF EXISTS "meal_photos_doctor_read"    ON storage.objects;

-- Path: {patient_id}/{filename}. Foldername(name)[1] = patient_id.
CREATE POLICY "meal_photos_patient_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'meal-photos'
    AND (storage.foldername(name))[1] = public.get_my_patient_id()::text
  );

CREATE POLICY "meal_photos_patient_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'meal-photos'
    AND (storage.foldername(name))[1] = public.get_my_patient_id()::text
  );

CREATE POLICY "meal_photos_patient_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'meal-photos'
    AND (storage.foldername(name))[1] = public.get_my_patient_id()::text
  );

-- Médico/admin: leitura de todas (segue mesmo princípio das tabelas relacionadas)
CREATE POLICY "meal_photos_doctor_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'meal-photos'
    AND public.get_my_role() IN ('admin','doctor')
  );
