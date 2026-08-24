-- ============================================================
-- Apex Tutoriais — migração Bunny → Supabase Storage + features de IA
-- (additive, idempotente; mantém Bunny columns nullable pra retro-compat)
-- ============================================================

-- 1. tutorials — adicionar colunas de Supabase Storage + IA
ALTER TABLE public.tutorials
  ADD COLUMN IF NOT EXISTS video_path        TEXT,
  ADD COLUMN IF NOT EXISTS video_mime        TEXT,
  ADD COLUMN IF NOT EXISTS video_size_bytes  BIGINT,
  ADD COLUMN IF NOT EXISTS thumbnail_path    TEXT,
  ADD COLUMN IF NOT EXISTS transcript_text   TEXT,
  ADD COLUMN IF NOT EXISTS transcript_lang   TEXT DEFAULT 'pt',
  ADD COLUMN IF NOT EXISTS transcript_vtt    TEXT,
  ADD COLUMN IF NOT EXISTS qna_enabled       BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS doctor_id         UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS required_tier     TEXT NOT NULL DEFAULT 'free'
                                             CHECK (required_tier IN ('free','pro','master')),
  ADD COLUMN IF NOT EXISTS view_count        INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS completion_count  INT NOT NULL DEFAULT 0;

-- Tornar bunny_video_id nullable (era NOT NULL — hoje opcional, legacy)
ALTER TABLE public.tutorials
  ALTER COLUMN bunny_video_id DROP NOT NULL;

-- Garante que pelo menos uma das fontes de vídeo está preenchida
ALTER TABLE public.tutorials
  DROP CONSTRAINT IF EXISTS tutorials_video_source_present;
ALTER TABLE public.tutorials
  ADD CONSTRAINT tutorials_video_source_present
  CHECK (video_path IS NOT NULL OR bunny_video_id IS NOT NULL);

CREATE INDEX IF NOT EXISTS idx_tutorials_doctor      ON public.tutorials(doctor_id);
CREATE INDEX IF NOT EXISTS idx_tutorials_tier_audience
  ON public.tutorials(required_tier, audience, published_at DESC)
  WHERE published_at IS NOT NULL AND archived_at IS NULL;

-- 2. tutorial_views — add source 'storage_progress' pra distinguir Plyr de Bunny iframe
ALTER TABLE public.tutorial_views
  DROP CONSTRAINT IF EXISTS tutorial_views_source_check;
ALTER TABLE public.tutorial_views
  ADD CONSTRAINT tutorial_views_source_check
  CHECK (source IN ('bunny_webhook','client_progress','storage_progress'));

-- track resume position (segundos) — diferente de pct
ALTER TABLE public.tutorial_views
  ADD COLUMN IF NOT EXISTS last_position_sec INT NOT NULL DEFAULT 0
                                            CHECK (last_position_sec >= 0);

-- 3. tutorial_qna_logs — auditoria + dataset pra fine-tune futuro
CREATE TABLE IF NOT EXISTS public.tutorial_qna_logs (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tutorial_id       UUID NOT NULL REFERENCES public.tutorials(id) ON DELETE CASCADE,
  user_profile_id   UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  timestamp_sec     NUMERIC NOT NULL CHECK (timestamp_sec >= 0),
  question          TEXT NOT NULL,
  answer            TEXT NOT NULL,
  context_chunk     TEXT,
  model_used        TEXT,
  tokens_in         INT,
  tokens_out        INT,
  helpful           BOOLEAN,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_tutorial_qna_tutorial ON public.tutorial_qna_logs(tutorial_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tutorial_qna_user     ON public.tutorial_qna_logs(user_profile_id, created_at DESC);

ALTER TABLE public.tutorial_qna_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "qna_owner_select" ON public.tutorial_qna_logs;
CREATE POLICY "qna_owner_select" ON public.tutorial_qna_logs FOR SELECT TO authenticated
  USING (user_profile_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "qna_owner_insert" ON public.tutorial_qna_logs;
CREATE POLICY "qna_owner_insert" ON public.tutorial_qna_logs FOR INSERT TO authenticated
  WITH CHECK (user_profile_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "qna_owner_update" ON public.tutorial_qna_logs;
CREATE POLICY "qna_owner_update" ON public.tutorial_qna_logs FOR UPDATE TO authenticated
  USING (user_profile_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()))
  WITH CHECK (user_profile_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "qna_admin_all" ON public.tutorial_qna_logs;
CREATE POLICY "qna_admin_all" ON public.tutorial_qna_logs FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin'));

-- 4. Storage buckets — tutorials (private) + tutorial-thumbnails (public)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'tutorials',
  'tutorials',
  false,
  524288000, -- 500 MB
  ARRAY['video/mp4','video/webm','video/quicktime','application/x-mpegURL','application/dash+xml']
)
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'tutorial-thumbnails',
  'tutorial-thumbnails',
  true,
  2097152, -- 2 MB
  ARRAY['image/jpeg','image/webp','image/png']
)
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- RLS — tutorials bucket: leitura via signed URL apenas (admin/doctor/service uploadam)
DROP POLICY IF EXISTS "tutorials_storage_authenticated_read" ON storage.objects;
CREATE POLICY "tutorials_storage_authenticated_read"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'tutorials');

DROP POLICY IF EXISTS "tutorials_storage_admin_write" ON storage.objects;
CREATE POLICY "tutorials_storage_admin_write"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'tutorials'
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid()
      AND role IN ('admin','doctor')
    )
  );

DROP POLICY IF EXISTS "tutorials_storage_admin_update" ON storage.objects;
CREATE POLICY "tutorials_storage_admin_update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'tutorials'
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid()
      AND role IN ('admin','doctor')
    )
  );

DROP POLICY IF EXISTS "tutorials_storage_admin_delete" ON storage.objects;
CREATE POLICY "tutorials_storage_admin_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'tutorials'
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid()
      AND role IN ('admin','doctor')
    )
  );

-- RLS — thumbnails bucket: leitura pública, escrita admin/doctor
DROP POLICY IF EXISTS "tutorial_thumbnails_public_read" ON storage.objects;
CREATE POLICY "tutorial_thumbnails_public_read"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'tutorial-thumbnails');

DROP POLICY IF EXISTS "tutorial_thumbnails_admin_write" ON storage.objects;
CREATE POLICY "tutorial_thumbnails_admin_write"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'tutorial-thumbnails'
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid()
      AND role IN ('admin','doctor')
    )
  );

DROP POLICY IF EXISTS "tutorial_thumbnails_admin_delete" ON storage.objects;
CREATE POLICY "tutorial_thumbnails_admin_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'tutorial-thumbnails'
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid()
      AND role IN ('admin','doctor')
    )
  );

-- 5. token_transactions — adicionar reason 'tutorial_watched'
ALTER TABLE public.token_transactions
  DROP CONSTRAINT IF EXISTS token_transactions_reason_check;
ALTER TABLE public.token_transactions
  ADD CONSTRAINT token_transactions_reason_check
  CHECK (reason IN (
    'welcome_bonus',
    'checkin', 'comment', 'meal_done',
    'publish_recipe', 'publish_workout',
    'share_conquest_clicked', 'share_publication_clicked',
    'publication_saves_10x',
    'tutorial_watched',
    'spend_nutri_msg', 'spend_plan_regen', 'spend_photo_meal',
    'monthly_cap_blocked',
    'admin_grant', 'admin_revoke'
  ));

-- 6. Updated_at trigger pra tutorials (já existe pattern em outras tables)
CREATE OR REPLACE FUNCTION public.touch_tutorials_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tutorials_updated_at ON public.tutorials;
CREATE TRIGGER trg_tutorials_updated_at
  BEFORE UPDATE ON public.tutorials
  FOR EACH ROW EXECUTE FUNCTION public.touch_tutorials_updated_at();
