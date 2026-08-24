-- Fase 3C: blog do doctor + portfolio gallery + reviews com foto

CREATE TABLE IF NOT EXISTS public.doctor_blog_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  slug text NOT NULL,
  title text NOT NULL,
  excerpt text,
  body_md text NOT NULL,
  cover_url text,
  tags text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  published_at timestamptz,
  view_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (doctor_id, slug)
);

CREATE INDEX IF NOT EXISTS doctor_blog_posts_doctor_status_idx
  ON public.doctor_blog_posts (doctor_id, status, published_at DESC);

CREATE INDEX IF NOT EXISTS doctor_blog_posts_published_idx
  ON public.doctor_blog_posts (published_at DESC)
  WHERE status = 'published';

CREATE TABLE IF NOT EXISTS public.doctor_portfolio (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  before_url text,
  after_url text NOT NULL,
  duration_label text,
  consent_obtained boolean NOT NULL DEFAULT false,
  consent_acknowledged_at timestamptz,
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  display_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (status != 'published' OR consent_obtained = true)
);

CREATE INDEX IF NOT EXISTS doctor_portfolio_doctor_idx
  ON public.doctor_portfolio (doctor_id, status, display_order);

ALTER TABLE public.doctor_reviews
  ADD COLUMN IF NOT EXISTS photo_url text;

CREATE OR REPLACE FUNCTION public.tg_touch_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS doctor_blog_posts_touch ON public.doctor_blog_posts;
CREATE TRIGGER doctor_blog_posts_touch BEFORE UPDATE ON public.doctor_blog_posts
  FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

DROP TRIGGER IF EXISTS doctor_portfolio_touch ON public.doctor_portfolio;
CREATE TRIGGER doctor_portfolio_touch BEFORE UPDATE ON public.doctor_portfolio
  FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

ALTER TABLE public.doctor_blog_posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS blog_public_read ON public.doctor_blog_posts;
CREATE POLICY blog_public_read ON public.doctor_blog_posts
  FOR SELECT USING (status = 'published');

DROP POLICY IF EXISTS blog_doctor_own_all ON public.doctor_blog_posts;
CREATE POLICY blog_doctor_own_all ON public.doctor_blog_posts
  FOR ALL USING (
    doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
  );

ALTER TABLE public.doctor_portfolio ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS portfolio_public_read ON public.doctor_portfolio;
CREATE POLICY portfolio_public_read ON public.doctor_portfolio
  FOR SELECT USING (status = 'published');

DROP POLICY IF EXISTS portfolio_doctor_own_all ON public.doctor_portfolio;
CREATE POLICY portfolio_doctor_own_all ON public.doctor_portfolio
  FOR ALL USING (
    doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
  );

-- Storage buckets aplicados via SQL editor (n�o via migration por ser API do storage):
-- INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES
--   ('blog-images',      'blog-images',      true, 5242880, ARRAY['image/jpeg','image/png','image/webp']),
--   ('portfolio-images', 'portfolio-images', true, 5242880, ARRAY['image/jpeg','image/png','image/webp']),
--   ('review-images',    'review-images',    true, 5242880, ARRAY['image/jpeg','image/png','image/webp']);
