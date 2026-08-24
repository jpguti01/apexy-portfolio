-- Exercise Library 3D — Fase 1 (Storage bucket)
-- Cria bucket público pra GIFs/WebM, modelos .glb e thumbnails.
-- Leitura pública sem auth. Escrita só via service role (scripts de seed).

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'exercise-assets',
  'exercise-assets',
  true,
  3145728,  -- 3MB hard cap (WebM 1MB + GLB 1.5MB + thumb 100KB, com folga)
  ARRAY['video/webm', 'model/gltf-binary', 'image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Policy: leitura pública (qualquer pessoa lê)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'exercise_assets_public_read'
  ) THEN
    CREATE POLICY "exercise_assets_public_read"
      ON storage.objects FOR SELECT
      USING (bucket_id = 'exercise-assets');
  END IF;
END $$;

-- Sem policy de INSERT/UPDATE/DELETE: só service role grava (bypassa RLS).
