-- food_library: adicionar marca (brand) + tier requerido + tier do doctor
-- Idempotente. food_library já existe no DB ainda que sem migration trackada.

-- 1. Garantir que a tabela existe (cria só se não existir; não mexe na existente)
CREATE TABLE IF NOT EXISTS public.food_library (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id     uuid REFERENCES public.doctors(id) ON DELETE CASCADE,
  name          text NOT NULL,
  category      text,
  unit          text NOT NULL DEFAULT 'g',
  ref_qty       numeric NOT NULL DEFAULT 100,
  ref_weight_g  numeric NOT NULL DEFAULT 100,
  protein_g     numeric NOT NULL DEFAULT 0,
  fat_g         numeric NOT NULL DEFAULT 0,
  carbs_g       numeric NOT NULL DEFAULT 0,
  fiber_g       numeric,
  sodium_mg     numeric,
  calories      numeric NOT NULL DEFAULT 0,
  is_public     boolean NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

-- 2. Marca (nullable — alimentos in natura ficam sem marca)
ALTER TABLE public.food_library
  ADD COLUMN IF NOT EXISTS brand text;

-- 3. Tier requerido pra ler o item público
--    free: visível a todos (TACO genéricos)
--    pro/master: visível só a doctors com plano pro+ (catálogo de marcas)
ALTER TABLE public.food_library
  ADD COLUMN IF NOT EXISTS required_tier text NOT NULL DEFAULT 'free'
  CHECK (required_tier IN ('free', 'pro', 'master'));

-- 4. Tier do nutricionista (espelha patients.subscription_tier)
--    Default 'master' pra não regredir doctors existentes; billing depois muda pra 'free'.
ALTER TABLE public.doctors
  ADD COLUMN IF NOT EXISTS subscription_tier text
  NOT NULL DEFAULT 'master'
  CHECK (subscription_tier IN ('free', 'pro', 'master'));

-- 5. Indexes pra busca e filtro por tier
CREATE INDEX IF NOT EXISTS food_library_search_idx
  ON public.food_library (lower(name), lower(coalesce(brand, '')));

CREATE INDEX IF NOT EXISTS food_library_public_tier_idx
  ON public.food_library (required_tier)
  WHERE is_public = true;

CREATE INDEX IF NOT EXISTS food_library_doctor_idx
  ON public.food_library (doctor_id)
  WHERE doctor_id IS NOT NULL;

-- 6. RLS policies (idempotente)
ALTER TABLE public.food_library ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "food_library_public_read" ON public.food_library;
CREATE POLICY "food_library_public_read" ON public.food_library
  FOR SELECT USING (is_public = true);

DROP POLICY IF EXISTS "food_library_doctor_own" ON public.food_library;
CREATE POLICY "food_library_doctor_own" ON public.food_library
  FOR SELECT USING (
    doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "food_library_doctor_insert" ON public.food_library;
CREATE POLICY "food_library_doctor_insert" ON public.food_library
  FOR INSERT WITH CHECK (
    doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "food_library_doctor_update" ON public.food_library;
CREATE POLICY "food_library_doctor_update" ON public.food_library
  FOR UPDATE USING (
    doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "food_library_doctor_delete" ON public.food_library;
CREATE POLICY "food_library_doctor_delete" ON public.food_library
  FOR DELETE USING (
    doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
  );
