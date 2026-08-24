-- Patient media review inbox.
-- Adds specialist-facing notification types for meal photos, progress photos,
-- workout photos/videos, and a generic media-submission table for future flows.

ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check
  CHECK (type IN (
    'follow',
    'like',
    'comment',
    'new_pro_patient',
    'new_master_patient',
    'trust_tier_upgrade',
    'progress_photo_uploaded',
    'food_photo_uploaded',
    'workout_media_uploaded'
  ));

ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_target_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_target_type_check
  CHECK (target_type IN (
    'workout_completion',
    'patient',
    'specialist_assignment',
    'trust_tier',
    'progress_photo',
    'food_log',
    'patient_media_submission'
  ));

CREATE TABLE IF NOT EXISTS public.patient_media_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id uuid REFERENCES public.doctors(id) ON DELETE SET NULL,
  submitted_by_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category text NOT NULL DEFAULT 'workout'
    CHECK (category IN ('meal', 'progress', 'workout', 'exercise', 'gym', 'other')),
  media_kind text NOT NULL
    CHECK (media_kind IN ('photo', 'video')),
  storage_bucket text,
  storage_path text,
  public_url text,
  title text,
  notes text CHECK (notes IS NULL OR length(notes) <= 1000),
  related_table text,
  related_id uuid,
  review_status text NOT NULL DEFAULT 'new'
    CHECK (review_status IN ('new', 'seen', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS patient_media_submissions_doctor_created_idx
  ON public.patient_media_submissions(doctor_id, created_at DESC);

CREATE INDEX IF NOT EXISTS patient_media_submissions_patient_created_idx
  ON public.patient_media_submissions(patient_id, created_at DESC);

ALTER TABLE public.patient_media_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "patient_media_select_own_or_doctor" ON public.patient_media_submissions;
DROP POLICY IF EXISTS "patient_media_insert_own" ON public.patient_media_submissions;
DROP POLICY IF EXISTS "patient_media_update_doctor" ON public.patient_media_submissions;

CREATE POLICY "patient_media_select_own_or_doctor" ON public.patient_media_submissions
  FOR SELECT TO authenticated
  USING (
    patient_id = public.get_my_patient_id()
    OR public.get_my_role() = 'admin'
    OR EXISTS (
      SELECT 1
      FROM public.doctors d
      JOIN public.profiles pr ON pr.id = d.profile_id
      WHERE pr.user_id = auth.uid()
        AND d.id = patient_media_submissions.doctor_id
    )
  );

CREATE POLICY "patient_media_insert_own" ON public.patient_media_submissions
  FOR INSERT TO authenticated
  WITH CHECK (
    patient_id = public.get_my_patient_id()
    AND submitted_by_profile_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "patient_media_update_doctor" ON public.patient_media_submissions
  FOR UPDATE TO authenticated
  USING (
    public.get_my_role() = 'admin'
    OR EXISTS (
      SELECT 1
      FROM public.doctors d
      JOIN public.profiles pr ON pr.id = d.profile_id
      WHERE pr.user_id = auth.uid()
        AND d.id = patient_media_submissions.doctor_id
    )
  )
  WITH CHECK (
    public.get_my_role() = 'admin'
    OR EXISTS (
      SELECT 1
      FROM public.doctors d
      JOIN public.profiles pr ON pr.id = d.profile_id
      WHERE pr.user_id = auth.uid()
        AND d.id = patient_media_submissions.doctor_id
    )
  );

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'workout-photos',
  'workout-photos',
  true,
  8388608,
  ARRAY['image/jpeg', 'image/webp', 'image/png']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'patient-media',
  'patient-media',
  false,
  52428800,
  ARRAY[
    'image/jpeg',
    'image/webp',
    'image/png',
    'video/mp4',
    'video/webm',
    'video/quicktime'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "workout_photos_patient_insert" ON storage.objects;
DROP POLICY IF EXISTS "workout_photos_patient_delete" ON storage.objects;

CREATE POLICY "workout_photos_patient_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'workout-photos'
    AND (storage.foldername(name))[1] = public.get_my_patient_id()::text
  );

CREATE POLICY "workout_photos_patient_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'workout-photos'
    AND (storage.foldername(name))[1] = public.get_my_patient_id()::text
  );

DROP POLICY IF EXISTS "patient_media_storage_read" ON storage.objects;
DROP POLICY IF EXISTS "patient_media_storage_insert" ON storage.objects;
DROP POLICY IF EXISTS "patient_media_storage_delete" ON storage.objects;

CREATE POLICY "patient_media_storage_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'patient-media'
    AND (
      (storage.foldername(name))[1] = public.get_my_patient_id()::text
      OR public.get_my_role() = 'admin'
      OR EXISTS (
        SELECT 1
        FROM public.patients p
        JOIN public.doctors d ON d.id = p.assigned_doctor_id
        JOIN public.profiles pr ON pr.id = d.profile_id
        WHERE p.id::text = (storage.foldername(name))[1]
          AND pr.user_id = auth.uid()
      )
    )
  );

CREATE POLICY "patient_media_storage_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'patient-media'
    AND (storage.foldername(name))[1] = public.get_my_patient_id()::text
  );

CREATE POLICY "patient_media_storage_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'patient-media'
    AND (storage.foldername(name))[1] = public.get_my_patient_id()::text
  );
