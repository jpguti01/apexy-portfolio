-- ============================================================
-- MIGRATION 008 — food_logs (Apex Vision: foto -> refeição)
-- Aditivo: novas tabelas, sem ALTER em existentes
-- ============================================================

CREATE TABLE IF NOT EXISTS public.food_logs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id      UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  logged_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  date            DATE NOT NULL DEFAULT current_date,

  photo_path      TEXT,
  meal_slot       TEXT NOT NULL DEFAULT 'outro'
                    CHECK (meal_slot IN ('cafe','almoco','lanche','jantar','outro')),

  total_kcal      NUMERIC(7,1) NOT NULL DEFAULT 0,
  total_protein_g NUMERIC(6,1) NOT NULL DEFAULT 0,
  total_carb_g    NUMERIC(6,1) NOT NULL DEFAULT 0,
  total_fat_g     NUMERIC(6,1) NOT NULL DEFAULT 0,

  confidence      TEXT NOT NULL DEFAULT 'medium'
                    CHECK (confidence IN ('high','medium','low')),
  source          TEXT NOT NULL DEFAULT 'photo'
                    CHECK (source IN ('photo','chat','manual')),

  ai_raw_response JSONB,
  notes           TEXT CHECK (notes IS NULL OR length(notes) <= 500),

  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_food_logs_patient_date
  ON public.food_logs(patient_id, date DESC);

CREATE TABLE IF NOT EXISTS public.food_log_items (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  food_log_id      UUID NOT NULL REFERENCES public.food_logs(id) ON DELETE CASCADE,

  name             TEXT NOT NULL,
  content_item_id  UUID REFERENCES public.content_items(id) ON DELETE SET NULL,

  quantity_g       NUMERIC(6,1) NOT NULL CHECK (quantity_g >= 0),
  kcal             NUMERIC(6,1) NOT NULL DEFAULT 0,
  protein_g        NUMERIC(5,1) NOT NULL DEFAULT 0,
  carb_g           NUMERIC(5,1) NOT NULL DEFAULT 0,
  fat_g            NUMERIC(5,1) NOT NULL DEFAULT 0,

  origin           TEXT NOT NULL CHECK (origin IN ('catalog','ai_estimate','manual')),
  position         INT NOT NULL DEFAULT 0,

  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_food_log_items_log
  ON public.food_log_items(food_log_id, position);

CREATE TABLE IF NOT EXISTS public.food_log_daily_usage (
  patient_id  UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  date        DATE NOT NULL DEFAULT current_date,
  count       INT NOT NULL DEFAULT 0,
  PRIMARY KEY (patient_id, date)
);

-- ============================================================
-- RLS — segue padrão de body_compositions/daily_checkins
-- ============================================================
ALTER TABLE public.food_logs            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_log_items       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_log_daily_usage ENABLE ROW LEVEL SECURITY;

-- food_logs: paciente CRUD próprio; doctor/admin SELECT (mesmo shape body_comp)
CREATE POLICY "food_logs_select" ON public.food_logs
  FOR SELECT USING (
    patient_id = public.get_my_patient_id()
    OR public.get_my_role() IN ('admin','doctor')
  );

CREATE POLICY "food_logs_insert" ON public.food_logs
  FOR INSERT WITH CHECK (
    patient_id = public.get_my_patient_id()
    OR public.get_my_role() = 'admin'
  );

CREATE POLICY "food_logs_update" ON public.food_logs
  FOR UPDATE USING (
    patient_id = public.get_my_patient_id()
    OR public.get_my_role() = 'admin'
  );

CREATE POLICY "food_logs_delete" ON public.food_logs
  FOR DELETE USING (
    patient_id = public.get_my_patient_id()
    OR public.get_my_role() = 'admin'
  );

-- food_log_items: herda permissão via parent
CREATE POLICY "food_log_items_select" ON public.food_log_items
  FOR SELECT USING (
    food_log_id IN (
      SELECT id FROM public.food_logs
      WHERE patient_id = public.get_my_patient_id()
         OR public.get_my_role() IN ('admin','doctor')
    )
  );

CREATE POLICY "food_log_items_insert" ON public.food_log_items
  FOR INSERT WITH CHECK (
    food_log_id IN (
      SELECT id FROM public.food_logs
      WHERE patient_id = public.get_my_patient_id()
         OR public.get_my_role() = 'admin'
    )
  );

CREATE POLICY "food_log_items_update" ON public.food_log_items
  FOR UPDATE USING (
    food_log_id IN (
      SELECT id FROM public.food_logs
      WHERE patient_id = public.get_my_patient_id()
         OR public.get_my_role() = 'admin'
    )
  );

CREATE POLICY "food_log_items_delete" ON public.food_log_items
  FOR DELETE USING (
    food_log_id IN (
      SELECT id FROM public.food_logs
      WHERE patient_id = public.get_my_patient_id()
         OR public.get_my_role() = 'admin'
    )
  );

-- food_log_daily_usage: paciente own + admin
CREATE POLICY "food_log_usage_select" ON public.food_log_daily_usage
  FOR SELECT USING (
    patient_id = public.get_my_patient_id()
    OR public.get_my_role() IN ('admin','doctor')
  );

CREATE POLICY "food_log_usage_insert" ON public.food_log_daily_usage
  FOR INSERT WITH CHECK (
    patient_id = public.get_my_patient_id()
    OR public.get_my_role() = 'admin'
  );

CREATE POLICY "food_log_usage_update" ON public.food_log_daily_usage
  FOR UPDATE USING (
    patient_id = public.get_my_patient_id()
    OR public.get_my_role() = 'admin'
  );

-- RPC: increment de quota foto (atômico)
CREATE OR REPLACE FUNCTION public.increment_food_log_usage(p_patient_id uuid, p_date date)
RETURNS int
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_count int;
BEGIN
  INSERT INTO public.food_log_daily_usage (patient_id, date, count)
       VALUES (p_patient_id, p_date, 1)
  ON CONFLICT (patient_id, date)
  DO UPDATE SET count = public.food_log_daily_usage.count + 1
  RETURNING count INTO new_count;
  RETURN new_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_food_log_usage(uuid, date) TO authenticated, service_role;
