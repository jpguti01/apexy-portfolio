-- food_library: auditoria de macros — corrige pizzas Sadia/Perdigão e 2 outliers TACO.
--
-- Pizzas Sadia/Perdigão: rótulo público indica ~247 kcal/100g (calabresa) e ~210 kcal/100g
-- (muçarela). Valores antigos estavam sub-dimensionados (254/239 kcal por 130g).
-- Novos valores batem com rótulo: ~321 kcal calabresa / ~274 kcal muçarela por 130g.
--
-- Outliers TACO (2 de 833 itens): kcal armazenada divergia do cálculo Atwater (P*4+C*4+L*9).
-- Tamarindo polpa: ajusta carbs (62.5 → 56) — kcal 239 confere com TACO 4ª ed.
-- Soja em grão cozida: ajusta kcal (173 → 154) — macros TACO já estavam corretos.

-- Pizzas calabresa (Sadia + Perdigão)
UPDATE public.food_library
   SET protein_g = 15, fat_g = 14, carbs_g = 36, fiber_g = 1.5, sodium_mg = 770, calories = 321
 WHERE is_public = true
   AND brand IN ('Sadia', 'Perdigão')
   AND name IN ('Pizza calabresa', 'Pizza calabresa congelada');

-- Pizzas muçarela (Sadia + Perdigão)
UPDATE public.food_library
   SET protein_g = 12, fat_g = 8.5, carbs_g = 39, fiber_g = 1.5, sodium_mg = 620, calories = 274
 WHERE is_public = true
   AND brand IN ('Sadia', 'Perdigão')
   AND name IN ('Pizza muçarela', 'Pizza muçarela congelada');

-- TACO outliers
UPDATE public.food_library
   SET carbs_g = 56
 WHERE is_public = true AND brand IS NULL AND name = 'Tamarindo polpa';

UPDATE public.food_library
   SET calories = 154
 WHERE is_public = true AND brand IS NULL AND name = 'Soja em grão cozida';
