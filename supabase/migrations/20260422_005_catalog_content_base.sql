-- ============================================================
-- MIGRATION 005 — Catalog base (Fase 1)
-- content_items polimórfico + subtipos recipe/workout + tags
-- ============================================================

-- Extensions (idempotent)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 1. Item base
CREATE TABLE IF NOT EXISTS public.content_items (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind            TEXT NOT NULL CHECK (kind IN ('recipe','workout','lesson','short')),
  title           TEXT NOT NULL CHECK (length(title) BETWEEN 3 AND 120),
  slug            TEXT UNIQUE NOT NULL,
  description     TEXT CHECK (description IS NULL OR length(description) <= 2000),
  cover_url       TEXT,
  duration_s      INT,
  faixa           TEXT NOT NULL DEFAULT 'community' CHECK (faixa IN ('community','expert')),
  status          TEXT NOT NULL DEFAULT 'published'
                    CHECK (status IN ('draft','sandbox','published','hidden','removed')),
  view_count      INT NOT NULL DEFAULT 0,
  trending_score  NUMERIC NOT NULL DEFAULT 0,
  published_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_content_items_kind_status
  ON public.content_items(kind, status) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_content_items_creator
  ON public.content_items(creator_id);
CREATE INDEX IF NOT EXISTS idx_content_items_trending
  ON public.content_items(trending_score DESC) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_content_items_title_trgm
  ON public.content_items USING GIN (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_content_items_desc_trgm
  ON public.content_items USING GIN (description gin_trgm_ops);

-- 2. Subtipo: receita
CREATE TABLE IF NOT EXISTS public.content_recipe_details (
  content_id   UUID PRIMARY KEY REFERENCES public.content_items(id) ON DELETE CASCADE,
  meal_type    TEXT CHECK (meal_type IN ('cafe','almoco','jantar','lanche','pre_treino','pos_treino','sobremesa','shake')),
  prep_min     INT CHECK (prep_min IS NULL OR prep_min BETWEEN 1 AND 600),
  servings     INT NOT NULL DEFAULT 1 CHECK (servings BETWEEN 1 AND 20),
  kcal         INT CHECK (kcal IS NULL OR kcal BETWEEN 0 AND 5000),
  protein_g    NUMERIC CHECK (protein_g IS NULL OR protein_g BETWEEN 0 AND 500),
  carb_g       NUMERIC CHECK (carb_g IS NULL OR carb_g BETWEEN 0 AND 1000),
  fat_g        NUMERIC CHECK (fat_g IS NULL OR fat_g BETWEEN 0 AND 500),
  diet_flags   TEXT[] NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS public.content_recipe_ingredients (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id  UUID NOT NULL REFERENCES public.content_items(id) ON DELETE CASCADE,
  position    INT NOT NULL,
  food_name   TEXT NOT NULL,
  amount      TEXT NOT NULL,
  taco_code   TEXT,
  UNIQUE (content_id, position)
);

CREATE TABLE IF NOT EXISTS public.content_recipe_steps (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id  UUID NOT NULL REFERENCES public.content_items(id) ON DELETE CASCADE,
  position    INT NOT NULL,
  text        TEXT NOT NULL CHECK (length(text) <= 500),
  UNIQUE (content_id, position)
);

-- 3. Subtipo: treino
CREATE TABLE IF NOT EXISTS public.content_workout_details (
  content_id      UUID PRIMARY KEY REFERENCES public.content_items(id) ON DELETE CASCADE,
  muscle_groups   TEXT[] NOT NULL CHECK (array_length(muscle_groups, 1) BETWEEN 1 AND 6),
  difficulty      TEXT CHECK (difficulty IN ('iniciante','intermediario','avancado')),
  equipment       TEXT CHECK (equipment IN ('livre','casa','academia_basica','academia_completa')),
  duration_min    INT NOT NULL CHECK (duration_min BETWEEN 5 AND 300)
);

CREATE TABLE IF NOT EXISTS public.content_workout_exercises (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id  UUID NOT NULL REFERENCES public.content_items(id) ON DELETE CASCADE,
  position    INT NOT NULL,
  name        TEXT NOT NULL,
  sets        INT CHECK (sets IS NULL OR sets BETWEEN 1 AND 20),
  reps        TEXT,
  rest_s      INT CHECK (rest_s IS NULL OR rest_s BETWEEN 0 AND 600),
  notes       TEXT,
  UNIQUE (content_id, position)
);

-- 4. Tags
CREATE TABLE IF NOT EXISTS public.content_tags (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT UNIQUE NOT NULL,
  label       TEXT NOT NULL,
  kind_scope  TEXT[] NOT NULL
);

CREATE TABLE IF NOT EXISTS public.content_item_tags (
  content_id  UUID REFERENCES public.content_items(id) ON DELETE CASCADE,
  tag_id      UUID REFERENCES public.content_tags(id) ON DELETE CASCADE,
  PRIMARY KEY (content_id, tag_id)
);

-- 5. Trigger updated_at
CREATE OR REPLACE FUNCTION public.tg_touch_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tg_content_items_updated ON public.content_items;
CREATE TRIGGER tg_content_items_updated
  BEFORE UPDATE ON public.content_items
  FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();
