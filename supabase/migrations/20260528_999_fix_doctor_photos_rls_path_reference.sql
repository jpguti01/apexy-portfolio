-- ============================================================
-- 20260528_999_fix_doctor_photos_rls_path_reference
-- ------------------------------------------------------------
-- As policies INSERT/UPDATE/DELETE de storage.objects pro bucket
-- doctor-photos comparavam d.id::text contra split_part(p.name, '/', 1)
-- — p.name é o nome do PROFILE ("Marina"), não o path do upload.
-- Como o nome do profile não tem '/', split_part retorna a string
-- inteira, que jamais bate com d.id (UUID). Resultado: TODO upload
-- (foto OU capa) falhava com "new row violates row-level security
-- policy" na rota /api/doctor-settings/{photo,cover}.
--
-- Fix: comparar split_part(storage.objects.name, '/', 1) — i.e.,
-- a primeira pasta do path do arquivo, que o handler sobe como
-- `<doctor_id>/cover-<ts>.<ext>` ou `<doctor_id>/photo-<ts>.<ext>`.
-- Usa pattern `= ANY (SELECT ...)` em vez de EXISTS pra evitar
-- ambiguidade da coluna `name` entre storage.objects e profiles.
--
-- Aplicado em PROD via MCP no mesmo dia. Arquivo mantido pra
-- environments futuros (staging, CI, recreate-from-zero).
-- ============================================================

DROP POLICY IF EXISTS doctor_photos_owner_write ON storage.objects;
DROP POLICY IF EXISTS doctor_photos_owner_update ON storage.objects;
DROP POLICY IF EXISTS doctor_photos_owner_delete ON storage.objects;

CREATE POLICY doctor_photos_owner_write ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'doctor-photos'
    AND (
      get_my_role() = 'admin'
      OR split_part(name, '/', 1) = ANY (
        SELECT d.id::text
          FROM doctors d
          JOIN profiles p ON p.id = d.profile_id
         WHERE p.user_id = auth.uid()
      )
    )
  );

CREATE POLICY doctor_photos_owner_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'doctor-photos'
    AND (
      get_my_role() = 'admin'
      OR split_part(name, '/', 1) = ANY (
        SELECT d.id::text
          FROM doctors d
          JOIN profiles p ON p.id = d.profile_id
         WHERE p.user_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    bucket_id = 'doctor-photos'
    AND (
      get_my_role() = 'admin'
      OR split_part(name, '/', 1) = ANY (
        SELECT d.id::text
          FROM doctors d
          JOIN profiles p ON p.id = d.profile_id
         WHERE p.user_id = auth.uid()
      )
    )
  );

CREATE POLICY doctor_photos_owner_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'doctor-photos'
    AND (
      get_my_role() = 'admin'
      OR split_part(name, '/', 1) = ANY (
        SELECT d.id::text
          FROM doctors d
          JOIN profiles p ON p.id = d.profile_id
         WHERE p.user_id = auth.uid()
      )
    )
  );
