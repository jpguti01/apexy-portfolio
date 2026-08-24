-- supabase/migrations/20260506_006_video_details.sql
-- ============================================================
-- MIGRATION 006 — Marketplace M3: vídeos (lesson/short)
-- Aditiva. Idempotente.
-- ============================================================

-- 1. content_video_details (subtipo de content_items pra kind=lesson/short)
CREATE TABLE IF NOT EXISTS public.content_video_details (
  content_id          UUID PRIMARY KEY REFERENCES public.content_items(id) ON DELETE CASCADE,
  storage_path        TEXT NOT NULL CHECK (length(storage_path) <= 500),
  thumbnail_url       TEXT,
  duration_seconds    INT CHECK (duration_seconds IS NULL OR duration_seconds BETWEEN 1 AND 14400),
  file_size_bytes     BIGINT CHECK (file_size_bytes IS NULL OR file_size_bytes BETWEEN 1 AND 5368709120),
  width_px            INT CHECK (width_px IS NULL OR width_px BETWEEN 64 AND 7680),
  height_px           INT CHECK (height_px IS NULL OR height_px BETWEEN 64 AND 4320),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Bucket de Storage `lesson-videos` (cria se não existir)
-- Idempotência via ON CONFLICT
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'lesson-videos',
  'lesson-videos',
  true,
  524288000,  -- 500MB max por upload
  ARRAY['video/mp4', 'video/webm', 'video/quicktime']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 3. RLS policies pro bucket
-- Path pattern: lesson-videos/{doctor_id}/{content_id}.mp4
DROP POLICY IF EXISTS "lesson_videos_select_public" ON storage.objects;
DROP POLICY IF EXISTS "lesson_videos_insert_doctor" ON storage.objects;
DROP POLICY IF EXISTS "lesson_videos_delete_doctor" ON storage.objects;

CREATE POLICY "lesson_videos_select_public" ON storage.objects
  FOR SELECT USING (bucket_id = 'lesson-videos');

CREATE POLICY "lesson_videos_insert_doctor" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'lesson-videos'
    AND (storage.foldername(name))[1] IN (
      SELECT d.id::text FROM public.doctors d
      JOIN public.profiles p ON p.id = d.profile_id
      WHERE p.user_id = auth.uid()
    )
  );

CREATE POLICY "lesson_videos_delete_doctor" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'lesson-videos'
    AND (storage.foldername(name))[1] IN (
      SELECT d.id::text FROM public.doctors d
      JOIN public.profiles p ON p.id = d.profile_id
      WHERE p.user_id = auth.uid()
    )
  );
