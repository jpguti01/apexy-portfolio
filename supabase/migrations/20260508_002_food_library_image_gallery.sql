-- food_library: galeria multi-foto via OFF (front, ingredients, nutrition, packaging)
-- Estrutura JSON: { front: url, ingredients: url, nutrition: url, packaging: url, source: "openfoodfacts", fetched_at: iso }
-- Populado por scripts/enrich-images-from-off.mjs
ALTER TABLE public.food_library
  ADD COLUMN IF NOT EXISTS image_urls jsonb;
