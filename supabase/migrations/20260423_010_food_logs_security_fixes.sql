-- ============================================================
-- MIGRATION 010 — food_logs security & atomicity fixes
-- Aditivo: substitui (CREATE OR REPLACE) RPCs e adiciona save atômico
-- ============================================================

-- 1) Guard em increment_food_log_usage: impede manipular contador de
--    outro paciente. SECURITY DEFINER permitia qualquer authenticated
--    chamar com qualquer p_patient_id e exaurir a quota da vítima.
CREATE OR REPLACE FUNCTION public.increment_food_log_usage(p_patient_id uuid, p_date date)
RETURNS int
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_count int;
BEGIN
  IF p_patient_id IS DISTINCT FROM public.get_my_patient_id()
     AND public.get_my_role() <> 'admin' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  INSERT INTO public.food_log_daily_usage (patient_id, date, count)
       VALUES (p_patient_id, p_date, 1)
  ON CONFLICT (patient_id, date)
  DO UPDATE SET count = public.food_log_daily_usage.count + 1
  RETURNING count INTO new_count;
  RETURN new_count;
END;
$$;

-- 2) Save atômico: insere food_logs + food_log_items numa única
--    transação. Substitui o "compensating delete" do route handler,
--    que deixava órfãos se o delete falhasse.
CREATE OR REPLACE FUNCTION public.save_food_log_with_items(
  p_patient_id      uuid,
  p_date            date,
  p_photo_path      text,
  p_meal_slot       text,
  p_total_kcal      numeric,
  p_total_protein_g numeric,
  p_total_carb_g    numeric,
  p_total_fat_g     numeric,
  p_confidence      text,
  p_source          text,
  p_notes           text,
  p_items           jsonb
)
RETURNS TABLE(id uuid, date date)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_log_id   uuid;
  new_log_date date;
BEGIN
  IF p_patient_id IS DISTINCT FROM public.get_my_patient_id()
     AND public.get_my_role() <> 'admin' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  INSERT INTO public.food_logs (
    patient_id, date, photo_path, meal_slot,
    total_kcal, total_protein_g, total_carb_g, total_fat_g,
    confidence, source, notes
  ) VALUES (
    p_patient_id, p_date, p_photo_path, p_meal_slot,
    p_total_kcal, p_total_protein_g, p_total_carb_g, p_total_fat_g,
    p_confidence, p_source, p_notes
  )
  RETURNING food_logs.id, food_logs.date INTO new_log_id, new_log_date;

  INSERT INTO public.food_log_items (
    food_log_id, name, content_item_id, quantity_g,
    kcal, protein_g, carb_g, fat_g, origin, position
  )
  SELECT
    new_log_id,
    (it->>'name')::text,
    NULLIF(it->>'content_item_id', '')::uuid,
    (it->>'quantity_g')::numeric,
    (it->>'kcal')::numeric,
    (it->>'protein_g')::numeric,
    (it->>'carb_g')::numeric,
    (it->>'fat_g')::numeric,
    (it->>'origin')::text,
    (it->>'position')::int
  FROM jsonb_array_elements(p_items) AS it;

  RETURN QUERY SELECT new_log_id, new_log_date;
END;
$$;

GRANT EXECUTE ON FUNCTION public.save_food_log_with_items(
  uuid, date, text, text, numeric, numeric, numeric, numeric,
  text, text, text, jsonb
) TO authenticated, service_role;
