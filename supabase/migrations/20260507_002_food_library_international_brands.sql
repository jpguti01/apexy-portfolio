-- food_library — Catálogo internacional Pro
-- Marcas globais disponíveis no mercado brasileiro (ou via importação) cobrindo
-- whey/suplementos US, iogurtes globais, protein bars, cereais, plant milk,
-- snacks, congelados, café europeu, energéticos, asiáticos, mexicanos.
-- Macros: rótulos públicos das marcas. Idempotente: WHERE NOT EXISTS por (lower(name) + brand).

INSERT INTO public.food_library
  (name, brand, category, unit, ref_qty, ref_weight_g, protein_g, fat_g, carbs_g, fiber_g, sodium_mg, calories, is_public, required_tier, doctor_id)
SELECT v.name, v.brand, v.category, v.unit, v.ref_qty, v.ref_weight_g, v.protein_g, v.fat_g, v.carbs_g, v.fiber_g, v.sodium_mg, v.calories, v.is_public, v.required_tier, v.doctor_id
FROM (VALUES
  -- ============================================================
  -- WHEY / SUPLEMENTOS US/UK/GLOBAL
  -- ============================================================
  ('Whey Impact baunilha', 'MyProtein', 'Suplementos', 'g', 25, 25, 21.0, 1.9, 1.0, 0.0, 50, 103, true, 'pro', NULL::uuid),
  ('Whey Impact chocolate', 'MyProtein', 'Suplementos', 'g', 25, 25, 21.0, 1.9, 1.5, 0.0, 50, 105, true, 'pro', NULL::uuid),
  ('Whey Impact morango', 'MyProtein', 'Suplementos', 'g', 25, 25, 21.0, 1.9, 1.5, 0.0, 50, 105, true, 'pro', NULL::uuid),
  ('Clear Whey limão', 'MyProtein', 'Suplementos', 'g', 25, 25, 20.0, 0.2, 0.7, 0.0, 30, 86, true, 'pro', NULL::uuid),
  ('Creatina monohidratada', 'MyProtein', 'Suplementos', 'g', 5, 5, 0.0, 0.0, 0.0, 0.0, 0, 0, true, 'pro', NULL::uuid),
  ('Whey Gold Standard chocolate', 'Optimum Nutrition', 'Suplementos', 'g', 31, 31, 24.0, 1.5, 3.0, 1.0, 130, 122, true, 'pro', NULL::uuid),
  ('Whey Gold Standard baunilha', 'Optimum Nutrition', 'Suplementos', 'g', 30, 30, 24.0, 1.0, 3.0, 0.0, 60, 119, true, 'pro', NULL::uuid),
  ('Whey Gold Standard cookies', 'Optimum Nutrition', 'Suplementos', 'g', 31, 31, 24.0, 2.0, 4.0, 0.5, 140, 130, true, 'pro', NULL::uuid),
  ('Pro Series whey chocolate', 'Optimum Nutrition', 'Suplementos', 'g', 36, 36, 25.0, 1.5, 4.0, 1.0, 95, 130, true, 'pro', NULL::uuid),
  ('ISO100 hydrolyzed chocolate', 'Dymatize', 'Suplementos', 'g', 31, 31, 25.0, 0.5, 1.0, 0.0, 90, 110, true, 'pro', NULL::uuid),
  ('ISO100 hydrolyzed baunilha', 'Dymatize', 'Suplementos', 'g', 30, 30, 25.0, 0.5, 1.0, 0.0, 130, 109, true, 'pro', NULL::uuid),
  ('Elite whey chocolate', 'Dymatize', 'Suplementos', 'g', 35, 35, 25.0, 2.0, 3.5, 1.0, 80, 132, true, 'pro', NULL::uuid),
  ('Syntha-6 chocolate', 'BSN', 'Suplementos', 'g', 47, 47, 22.0, 6.0, 15.0, 5.0, 220, 200, true, 'pro', NULL::uuid),
  ('Syntha-6 baunilha', 'BSN', 'Suplementos', 'g', 47, 47, 22.0, 6.0, 15.0, 5.0, 220, 200, true, 'pro', NULL::uuid),
  ('Nitro-Tech baunilha', 'MuscleTech', 'Suplementos', 'g', 33, 33, 30.0, 2.5, 4.0, 1.0, 200, 162, true, 'pro', NULL::uuid),
  ('Cellucor C4 Original cherry', 'Cellucor', 'Suplementos', 'g', 6.5, 6.5, 0.0, 0.0, 1.0, 0.0, 90, 5, true, 'pro', NULL::uuid),
  ('Cellucor C4 Ultimate', 'Cellucor', 'Suplementos', 'g', 11, 11, 0.0, 0.0, 2.0, 0.0, 105, 10, true, 'pro', NULL::uuid),
  ('Animal Pak suplemento', 'Universal Nutrition', 'Suplementos', 'unidade', 1, 11, 8.0, 1.0, 5.0, 0.0, 100, 70, true, 'pro', NULL::uuid),
  ('Premier Protein shake chocolate', 'Premier Protein', 'Bebidas', 'ml', 325, 325, 30.0, 3.0, 5.0, 1.0, 230, 160, true, 'pro', NULL::uuid),
  ('Premier Protein shake baunilha', 'Premier Protein', 'Bebidas', 'ml', 325, 325, 30.0, 3.0, 4.0, 1.0, 230, 160, true, 'pro', NULL::uuid),
  ('Muscle Milk genuine chocolate', 'Muscle Milk', 'Bebidas', 'ml', 414, 414, 25.0, 9.0, 9.0, 5.0, 200, 220, true, 'pro', NULL::uuid),
  ('Core Power 26g protein', 'Fairlife', 'Bebidas', 'ml', 414, 414, 26.0, 4.5, 7.0, 0.0, 150, 170, true, 'pro', NULL::uuid),
  ('Core Power 42g elite', 'Fairlife', 'Bebidas', 'ml', 414, 414, 42.0, 4.5, 9.0, 0.0, 240, 230, true, 'pro', NULL::uuid),
  ('Isopure zero carb baunilha', 'Isopure', 'Suplementos', 'g', 31, 31, 25.0, 0.0, 0.0, 0.0, 220, 100, true, 'pro', NULL::uuid),
  ('Ghost whey peanut butter', 'Ghost', 'Suplementos', 'g', 33, 33, 25.0, 1.5, 4.0, 1.0, 120, 130, true, 'pro', NULL::uuid),
  ('Redcon1 MRE whole food', 'Redcon1', 'Suplementos', 'g', 122, 122, 47.0, 6.0, 75.0, 5.0, 360, 540, true, 'pro', NULL::uuid),

  -- ============================================================
  -- IOGURTES / DAIRY GLOBAL
  -- ============================================================
  ('Greek yogurt non-fat plain', 'Chobani', 'Laticínios', 'g', 170, 170, 17.0, 0.0, 6.0, 0.0, 65, 90, true, 'pro', NULL::uuid),
  ('Greek yogurt non-fat morango', 'Chobani', 'Laticínios', 'g', 150, 150, 12.0, 0.0, 17.0, 0.0, 50, 120, true, 'pro', NULL::uuid),
  ('Greek yogurt zero açúcar baunilha', 'Chobani', 'Laticínios', 'g', 150, 150, 11.0, 0.0, 5.0, 0.0, 55, 60, true, 'pro', NULL::uuid),
  ('Flip Greek yogurt almond coco', 'Chobani', 'Laticínios', 'g', 150, 150, 12.0, 8.0, 22.0, 1.0, 65, 220, true, 'pro', NULL::uuid),
  ('Total 0% plain Greek', 'Fage', 'Laticínios', 'g', 170, 170, 18.0, 0.0, 5.0, 0.0, 65, 90, true, 'pro', NULL::uuid),
  ('Total 5% plain Greek', 'Fage', 'Laticínios', 'g', 170, 170, 17.0, 9.0, 6.0, 0.0, 70, 180, true, 'pro', NULL::uuid),
  ('Total split cup honey', 'Fage', 'Laticínios', 'g', 150, 150, 13.0, 4.5, 19.0, 0.0, 50, 170, true, 'pro', NULL::uuid),
  ('Skyr Icelandic plain', 'Siggi''s', 'Laticínios', 'g', 150, 150, 17.0, 0.0, 6.0, 0.0, 60, 100, true, 'pro', NULL::uuid),
  ('Skyr blueberry', 'Siggi''s', 'Laticínios', 'g', 150, 150, 14.0, 0.0, 13.0, 0.0, 55, 110, true, 'pro', NULL::uuid),
  ('Activia natural', 'Activia', 'Laticínios', 'g', 100, 100, 4.5, 1.5, 8.0, 0.0, 50, 65, true, 'pro', NULL::uuid),
  ('Activia morango', 'Activia', 'Laticínios', 'g', 100, 100, 4.0, 1.4, 11.0, 0.0, 50, 75, true, 'pro', NULL::uuid),
  ('Oikos Triple Zero baunilha', 'Oikos', 'Laticínios', 'g', 150, 150, 15.0, 0.0, 9.0, 0.0, 55, 100, true, 'pro', NULL::uuid),
  ('Oikos Greek nonfat plain', 'Oikos', 'Laticínios', 'g', 170, 170, 14.0, 0.0, 6.0, 0.0, 80, 80, true, 'pro', NULL::uuid),
  ('Yoplait Original strawberry', 'Yoplait', 'Laticínios', 'g', 170, 170, 5.0, 1.5, 25.0, 0.0, 80, 140, true, 'pro', NULL::uuid),
  ('Light & Fit Greek vanilla', 'Light & Fit', 'Laticínios', 'g', 150, 150, 12.0, 0.0, 9.0, 0.0, 60, 80, true, 'pro', NULL::uuid),

  -- ============================================================
  -- PROTEIN BARS GLOBAIS
  -- ============================================================
  ('Quest Bar chocolate chip cookie', 'Quest Nutrition', 'Refeição', 'unidade', 1, 60, 21.0, 8.0, 22.0, 14.0, 240, 200, true, 'pro', NULL::uuid),
  ('Quest Bar cookies and cream', 'Quest Nutrition', 'Refeição', 'unidade', 1, 60, 21.0, 8.0, 22.0, 14.0, 250, 200, true, 'pro', NULL::uuid),
  ('Quest Bar peanut butter', 'Quest Nutrition', 'Refeição', 'unidade', 1, 60, 20.0, 9.0, 21.0, 13.0, 290, 200, true, 'pro', NULL::uuid),
  ('Quest Hero bar chocolate caramel', 'Quest Nutrition', 'Refeição', 'unidade', 1, 60, 17.0, 11.0, 17.0, 7.0, 230, 220, true, 'pro', NULL::uuid),
  ('Clif Bar chocolate chip', 'Clif Bar', 'Refeição', 'unidade', 1, 68, 9.0, 6.0, 42.0, 4.0, 150, 250, true, 'pro', NULL::uuid),
  ('Clif Builder''s protein bar', 'Clif Bar', 'Refeição', 'unidade', 1, 68, 20.0, 9.0, 30.0, 3.0, 250, 280, true, 'pro', NULL::uuid),
  ('KIND dark chocolate nuts sea salt', 'KIND', 'Refeição', 'unidade', 1, 40, 6.0, 14.0, 16.0, 7.0, 125, 200, true, 'pro', NULL::uuid),
  ('KIND breakfast oats protein', 'KIND', 'Refeição', 'unidade', 1, 50, 8.0, 7.0, 23.0, 5.0, 100, 200, true, 'pro', NULL::uuid),
  ('RXBAR chocolate sea salt', 'RXBAR', 'Refeição', 'unidade', 1, 52, 12.0, 9.0, 23.0, 5.0, 200, 210, true, 'pro', NULL::uuid),
  ('RXBAR peanut butter', 'RXBAR', 'Refeição', 'unidade', 1, 52, 12.0, 9.0, 23.0, 5.0, 130, 210, true, 'pro', NULL::uuid),
  ('Larabar cherry pie', 'Larabar', 'Refeição', 'unidade', 1, 48, 4.0, 9.0, 25.0, 4.0, 0, 200, true, 'pro', NULL::uuid),
  ('ONE Bar birthday cake', 'ONE', 'Refeição', 'unidade', 1, 60, 20.0, 7.0, 24.0, 9.0, 220, 220, true, 'pro', NULL::uuid),
  ('Pure Protein bar chocolate peanut', 'Pure Protein', 'Refeição', 'unidade', 1, 50, 21.0, 5.0, 17.0, 1.0, 180, 200, true, 'pro', NULL::uuid),
  ('Power Crunch original peanut', 'Power Crunch', 'Refeição', 'unidade', 1, 40, 14.0, 11.0, 10.0, 1.0, 90, 200, true, 'pro', NULL::uuid),
  ('Built Bar coconut almond', 'Built Bar', 'Refeição', 'unidade', 1, 49, 17.0, 4.0, 22.0, 6.0, 75, 180, true, 'pro', NULL::uuid),

  -- ============================================================
  -- CEREAIS GLOBAIS
  -- ============================================================
  ('Cheerios original', 'Cheerios', 'Carboidratos', 'g', 28, 28, 3.0, 2.0, 20.0, 3.0, 140, 100, true, 'pro', NULL::uuid),
  ('Honey Nut Cheerios', 'Cheerios', 'Carboidratos', 'g', 28, 28, 2.0, 1.5, 23.0, 2.0, 160, 110, true, 'pro', NULL::uuid),
  ('Multi-Grain Cheerios', 'Cheerios', 'Carboidratos', 'g', 28, 28, 2.0, 1.0, 23.0, 3.0, 140, 100, true, 'pro', NULL::uuid),
  ('Special K original', 'Special K', 'Carboidratos', 'g', 31, 31, 6.0, 0.5, 24.0, 1.0, 220, 120, true, 'pro', NULL::uuid),
  ('Special K red berries', 'Special K', 'Carboidratos', 'g', 31, 31, 4.0, 0.5, 27.0, 3.0, 190, 120, true, 'pro', NULL::uuid),
  ('Frosted Flakes', 'Kellogg''s', 'Carboidratos', 'g', 30, 30, 1.0, 0.0, 28.0, 0.0, 140, 110, true, 'pro', NULL::uuid),
  ('Rice Krispies', 'Kellogg''s', 'Carboidratos', 'g', 33, 33, 2.0, 0.0, 29.0, 0.0, 220, 130, true, 'pro', NULL::uuid),
  ('Lucky Charms', 'General Mills', 'Carboidratos', 'g', 27, 27, 2.0, 1.0, 22.0, 2.0, 170, 110, true, 'pro', NULL::uuid),
  ('Kashi GO crunch protein', 'Kashi', 'Carboidratos', 'g', 50, 50, 11.0, 2.5, 36.0, 6.0, 100, 190, true, 'pro', NULL::uuid),
  ('Quaker oats overnight', 'Quaker', 'Carboidratos', 'g', 60, 60, 7.0, 5.0, 41.0, 5.0, 290, 230, true, 'pro', NULL::uuid),
  ('Granola Heritage flakes', 'Nature''s Path', 'Carboidratos', 'g', 50, 50, 5.0, 1.0, 39.0, 5.0, 150, 180, true, 'pro', NULL::uuid),

  -- ============================================================
  -- PLANT MILK / DAIRY ALTERNATIVES
  -- ============================================================
  ('Oat drink barista edition', 'Oatly', 'Bebidas', 'ml', 100, 100, 1.0, 1.5, 6.7, 0.8, 36, 60, true, 'pro', NULL::uuid),
  ('Oat drink original', 'Oatly', 'Bebidas', 'ml', 100, 100, 1.0, 1.5, 6.7, 0.8, 40, 45, true, 'pro', NULL::uuid),
  ('Oat drink chocolate', 'Oatly', 'Bebidas', 'ml', 100, 100, 1.0, 1.5, 9.5, 0.8, 40, 65, true, 'pro', NULL::uuid),
  ('Almond milk unsweetened', 'Silk', 'Bebidas', 'ml', 240, 240, 1.0, 2.5, 1.0, 1.0, 170, 30, true, 'pro', NULL::uuid),
  ('Soy milk original', 'Silk', 'Bebidas', 'ml', 240, 240, 8.0, 4.0, 8.0, 2.0, 95, 110, true, 'pro', NULL::uuid),
  ('Protein almond milk vanilla', 'Silk', 'Bebidas', 'ml', 240, 240, 10.0, 4.5, 7.0, 2.0, 200, 110, true, 'pro', NULL::uuid),
  ('Almondmilk barista blend', 'Califia Farms', 'Bebidas', 'ml', 240, 240, 2.0, 5.0, 3.0, 0.0, 75, 60, true, 'pro', NULL::uuid),
  ('Cold brew almondmilk latte', 'Califia Farms', 'Bebidas', 'ml', 240, 240, 2.0, 6.0, 13.0, 0.0, 100, 120, true, 'pro', NULL::uuid),
  ('Soy original organic', 'Pacific Foods', 'Bebidas', 'ml', 240, 240, 8.0, 4.0, 8.0, 1.0, 75, 90, true, 'pro', NULL::uuid),

  -- ============================================================
  -- CRACKERS / SNACKS GLOBAIS
  -- ============================================================
  ('Triscuit original', 'Triscuit', 'Carboidratos', 'g', 28, 28, 3.0, 3.0, 19.0, 3.0, 100, 120, true, 'pro', NULL::uuid),
  ('Wheat Thins original', 'Wheat Thins', 'Carboidratos', 'g', 28, 28, 2.0, 5.0, 21.0, 3.0, 200, 140, true, 'pro', NULL::uuid),
  ('Ritz crackers original', 'Ritz', 'Carboidratos', 'g', 16, 16, 1.0, 4.0, 10.0, 0.0, 130, 80, true, 'pro', NULL::uuid),
  ('Cheez-It original', 'Cheez-It', 'Carboidratos', 'g', 27, 27, 4.0, 8.0, 17.0, 1.0, 230, 150, true, 'pro', NULL::uuid),
  ('Goldfish cheddar', 'Goldfish', 'Carboidratos', 'g', 30, 30, 3.0, 5.0, 20.0, 1.0, 250, 140, true, 'pro', NULL::uuid),
  ('SkinnyPop original popcorn', 'SkinnyPop', 'Carboidratos', 'g', 28, 28, 2.0, 9.0, 15.0, 3.0, 75, 150, true, 'pro', NULL::uuid),
  ('Smartfood white cheddar popcorn', 'Smartfood', 'Carboidratos', 'g', 28, 28, 3.0, 10.0, 14.0, 2.0, 290, 160, true, 'pro', NULL::uuid),
  ('Doritos Nacho Cheese', 'Doritos', 'Carboidratos', 'g', 28, 28, 2.0, 8.0, 16.0, 1.0, 210, 140, true, 'pro', NULL::uuid),
  ('Doritos Cool Ranch', 'Doritos', 'Carboidratos', 'g', 28, 28, 2.0, 8.0, 16.0, 1.0, 180, 150, true, 'pro', NULL::uuid),
  ('Cheetos crunchy', 'Cheetos', 'Carboidratos', 'g', 28, 28, 2.0, 10.0, 13.0, 1.0, 250, 160, true, 'pro', NULL::uuid),
  ('Tostitos Original Restaurant', 'Tostitos', 'Carboidratos', 'g', 28, 28, 2.0, 6.0, 19.0, 2.0, 110, 140, true, 'pro', NULL::uuid),
  ('Sun Chips Harvest Cheddar', 'Sun Chips', 'Carboidratos', 'g', 28, 28, 2.0, 6.0, 18.0, 2.0, 140, 140, true, 'pro', NULL::uuid),

  -- ============================================================
  -- CHOCOLATES / DOCES GLOBAIS
  -- ============================================================
  ('Snickers original', 'Snickers', 'Outros', 'unidade', 1, 52, 4.0, 12.0, 33.0, 1.0, 120, 250, true, 'pro', NULL::uuid),
  ('Twix caramel', 'Twix', 'Outros', 'unidade', 1, 50, 2.0, 12.0, 32.0, 1.0, 100, 250, true, 'pro', NULL::uuid),
  ('M&Ms peanut', 'M&Ms', 'Outros', 'g', 49, 49, 5.0, 13.0, 30.0, 2.0, 25, 250, true, 'pro', NULL::uuid),
  ('M&Ms milk chocolate', 'M&Ms', 'Outros', 'g', 47, 47, 2.0, 9.0, 33.0, 1.0, 30, 230, true, 'pro', NULL::uuid),
  ('KitKat 4 fingers', 'KitKat', 'Outros', 'unidade', 1, 41.5, 3.0, 11.0, 26.0, 0.5, 25, 210, true, 'pro', NULL::uuid),
  ('Reese''s Peanut Butter Cup', 'Reese''s', 'Outros', 'unidade', 1, 42, 5.0, 13.0, 24.0, 2.0, 150, 220, true, 'pro', NULL::uuid),
  ('Hershey''s Kisses', 'Hershey''s', 'Outros', 'g', 41, 41, 3.0, 13.0, 25.0, 1.0, 35, 230, true, 'pro', NULL::uuid),
  ('Cadbury Dairy Milk', 'Cadbury', 'Outros', 'g', 40, 40, 3.0, 13.0, 24.0, 1.0, 60, 220, true, 'pro', NULL::uuid),
  ('Kinder Bueno', 'Kinder', 'Outros', 'unidade', 1, 43, 3.5, 14.0, 23.5, 0.0, 35, 240, true, 'pro', NULL::uuid),
  ('Kinder Chocolate', 'Kinder', 'Outros', 'unidade', 1, 12.5, 1.0, 4.4, 7.0, 0.0, 13, 73, true, 'pro', NULL::uuid),
  ('Lindt Lindor truffle milk', 'Lindt', 'Outros', 'unidade', 1, 12.5, 1.0, 5.5, 6.0, 0.0, 5, 73, true, 'pro', NULL::uuid),
  ('Lindt 70% dark chocolate', 'Lindt', 'Outros', 'g', 30, 30, 3.0, 13.0, 14.0, 3.0, 5, 180, true, 'pro', NULL::uuid),
  ('Toblerone milk chocolate', 'Toblerone', 'Outros', 'g', 35, 35, 2.0, 11.0, 21.0, 0.5, 30, 190, true, 'pro', NULL::uuid),
  ('Ferrero Rocher', 'Ferrero', 'Outros', 'unidade', 1, 12.5, 1.0, 5.5, 6.0, 0.0, 5, 73, true, 'pro', NULL::uuid),
  ('Oreo cookies original', 'Oreo', 'Outros', 'unidade', 3, 34, 1.0, 7.0, 25.0, 1.0, 135, 160, true, 'pro', NULL::uuid),
  ('Oreo Double Stuf', 'Oreo', 'Outros', 'unidade', 2, 29, 1.0, 7.0, 21.0, 1.0, 95, 140, true, 'pro', NULL::uuid),

  -- ============================================================
  -- COFFEE / TEA GLOBAL
  -- ============================================================
  ('Café espresso Qualità Rossa', 'Lavazza', 'Bebidas', 'g', 7, 7, 0.0, 0.0, 0.0, 0.0, 0, 0, true, 'pro', NULL::uuid),
  ('Café espresso Super Crema', 'Lavazza', 'Bebidas', 'g', 7, 7, 0.0, 0.0, 0.0, 0.0, 0, 0, true, 'pro', NULL::uuid),
  ('Café espresso Classico', 'Illy', 'Bebidas', 'g', 7, 7, 0.0, 0.0, 0.0, 0.0, 0, 0, true, 'pro', NULL::uuid),
  ('Cold brew black unsweetened', 'Starbucks', 'Bebidas', 'ml', 240, 240, 1.0, 0.0, 0.0, 0.0, 5, 5, true, 'pro', NULL::uuid),
  ('Frappuccino caramel', 'Starbucks', 'Bebidas', 'ml', 405, 405, 12.0, 9.0, 65.0, 0.0, 220, 380, true, 'pro', NULL::uuid),
  ('Doubleshot espresso', 'Starbucks', 'Bebidas', 'ml', 200, 200, 8.0, 5.0, 25.0, 0.0, 130, 180, true, 'pro', NULL::uuid),
  ('Earl Grey tea bag', 'Twinings', 'Bebidas', 'unidade', 1, 2, 0.0, 0.0, 0.0, 0.0, 0, 0, true, 'pro', NULL::uuid),
  ('English Breakfast tea bag', 'Twinings', 'Bebidas', 'unidade', 1, 2, 0.0, 0.0, 0.0, 0.0, 0, 0, true, 'pro', NULL::uuid),

  -- ============================================================
  -- ENERGY DRINKS / BEBIDAS FUNCIONAIS
  -- ============================================================
  ('Bang energy drink', 'Bang', 'Bebidas', 'ml', 473, 473, 0.0, 0.0, 1.0, 0.0, 80, 0, true, 'pro', NULL::uuid),
  ('Celsius original', 'Celsius', 'Bebidas', 'ml', 355, 355, 0.0, 0.0, 2.0, 0.0, 0, 10, true, 'pro', NULL::uuid),
  ('Rockstar Energy original', 'Rockstar', 'Bebidas', 'ml', 240, 240, 0.0, 0.0, 31.0, 0.0, 70, 130, true, 'pro', NULL::uuid),
  ('5-hour Energy berry', '5-hour Energy', 'Bebidas', 'ml', 57, 57, 0.0, 0.0, 0.0, 0.0, 18, 4, true, 'pro', NULL::uuid),
  ('La Croix lime sparkling', 'La Croix', 'Bebidas', 'ml', 355, 355, 0.0, 0.0, 0.0, 0.0, 0, 0, true, 'pro', NULL::uuid),
  ('La Croix grapefruit', 'La Croix', 'Bebidas', 'ml', 355, 355, 0.0, 0.0, 0.0, 0.0, 0, 0, true, 'pro', NULL::uuid),
  ('Topo Chico mineral water', 'Topo Chico', 'Bebidas', 'ml', 355, 355, 0.0, 0.0, 0.0, 0.0, 60, 0, true, 'pro', NULL::uuid),
  ('Bubly grapefruit sparkling', 'Bubly', 'Bebidas', 'ml', 355, 355, 0.0, 0.0, 0.0, 0.0, 0, 0, true, 'pro', NULL::uuid),
  ('Spindrift raspberry lime', 'Spindrift', 'Bebidas', 'ml', 355, 355, 0.0, 0.0, 3.0, 0.0, 0, 12, true, 'pro', NULL::uuid),
  ('GT''s Synergy gingerade kombucha', 'GT''s Living Foods', 'Bebidas', 'ml', 240, 240, 0.0, 0.0, 8.0, 0.0, 10, 30, true, 'pro', NULL::uuid),
  ('Kevita master brew kombucha', 'KeVita', 'Bebidas', 'ml', 240, 240, 0.0, 0.0, 4.0, 0.0, 5, 25, true, 'pro', NULL::uuid),

  -- ============================================================
  -- PASTA / GRAINS / CONDIMENTS GLOBAIS
  -- ============================================================
  ('Spaghetti n.5 cru', 'Barilla', 'Carboidratos', 'g', 80, 80, 11.2, 1.2, 60.7, 2.4, 7, 285, true, 'pro', NULL::uuid),
  ('Penne Rigate cru', 'Barilla', 'Carboidratos', 'g', 80, 80, 11.2, 1.2, 60.7, 2.4, 7, 285, true, 'pro', NULL::uuid),
  ('Whole Grain Spaghetti cru', 'Barilla', 'Carboidratos', 'g', 80, 80, 11.0, 1.5, 60.0, 7.0, 0, 280, true, 'pro', NULL::uuid),
  ('Protein+ rotini cru', 'Barilla', 'Carboidratos', 'g', 80, 80, 17.0, 1.5, 51.0, 7.0, 0, 280, true, 'pro', NULL::uuid),
  ('Spaghetti n.12 cru', 'De Cecco', 'Carboidratos', 'g', 80, 80, 11.5, 1.4, 60.4, 2.7, 7, 286, true, 'pro', NULL::uuid),
  ('Soy sauce regular', 'Kikkoman', 'Outros', 'ml', 15, 15, 1.7, 0.0, 1.3, 0.0, 1010, 12, true, 'pro', NULL::uuid),
  ('Soy sauce less sodium', 'Kikkoman', 'Outros', 'ml', 15, 15, 1.6, 0.0, 1.0, 0.0, 575, 10, true, 'pro', NULL::uuid),
  ('Teriyaki marinade', 'Kikkoman', 'Outros', 'ml', 15, 15, 1.0, 0.0, 3.0, 0.0, 590, 15, true, 'pro', NULL::uuid),
  ('Sriracha hot chili sauce', 'Huy Fong', 'Outros', 'ml', 5, 5, 0.0, 0.0, 1.0, 0.0, 80, 5, true, 'pro', NULL::uuid),
  ('Nutella hazelnut spread', 'Nutella', 'Outros', 'g', 15, 15, 1.0, 5.0, 8.0, 0.5, 5, 80, true, 'pro', NULL::uuid),
  ('Peanut butter creamy', 'Skippy', 'Outros', 'g', 32, 32, 7.0, 16.0, 7.0, 2.0, 150, 190, true, 'pro', NULL::uuid),
  ('Peanut butter natural creamy', 'Jif', 'Outros', 'g', 32, 32, 7.0, 16.0, 6.0, 2.0, 90, 190, true, 'pro', NULL::uuid),
  ('Almond butter creamy', 'Justin''s', 'Outros', 'g', 32, 32, 7.0, 18.0, 6.0, 4.0, 0, 200, true, 'pro', NULL::uuid),

  -- ============================================================
  -- FROZEN MEALS / READY MEALS
  -- ============================================================
  ('Lean Cuisine herb chicken', 'Lean Cuisine', 'Refeição', 'g', 240, 240, 19.0, 5.0, 27.0, 4.0, 510, 230, true, 'pro', NULL::uuid),
  ('Healthy Choice power bowl', 'Healthy Choice', 'Refeição', 'g', 269, 269, 19.0, 7.0, 38.0, 8.0, 480, 290, true, 'pro', NULL::uuid),
  ('Amy''s Mexican casserole', 'Amy''s', 'Refeição', 'g', 269, 269, 11.0, 12.0, 47.0, 9.0, 770, 360, true, 'pro', NULL::uuid),
  ('Stouffer''s lasagna', 'Stouffer''s', 'Refeição', 'g', 290, 290, 21.0, 12.0, 33.0, 4.0, 870, 320, true, 'pro', NULL::uuid),

  -- ============================================================
  -- ASIAN / GLOBAL SNACKS
  -- ============================================================
  ('Pocky chocolate', 'Pocky', 'Outros', 'unidade', 1, 35, 2.0, 5.0, 23.0, 0.5, 50, 145, true, 'pro', NULL::uuid),
  ('Hello Panda chocolate', 'Meiji', 'Outros', 'g', 26, 26, 2.0, 6.0, 17.0, 0.0, 30, 130, true, 'pro', NULL::uuid),
  ('Choco Pie', 'Lotte', 'Outros', 'unidade', 1, 28, 2.0, 5.0, 21.0, 0.5, 65, 140, true, 'pro', NULL::uuid),
  ('Yakult original', 'Yakult', 'Laticínios', 'ml', 65, 65, 1.5, 0.1, 11.4, 0.0, 19, 50, true, 'pro', NULL::uuid),
  ('Top Ramen chicken flavor', 'Nissin', 'Refeição', 'g', 43, 43, 4.0, 7.0, 26.0, 1.0, 870, 190, true, 'pro', NULL::uuid),
  ('Cup Noodles shrimp', 'Nissin', 'Refeição', 'g', 64, 64, 7.0, 12.0, 39.0, 2.0, 1080, 290, true, 'pro', NULL::uuid),

  -- ============================================================
  -- MEXICAN / TEX-MEX
  -- ============================================================
  ('Refried beans traditional', 'Old El Paso', 'Proteínas', 'g', 130, 130, 7.0, 1.0, 18.0, 6.0, 580, 100, true, 'pro', NULL::uuid),
  ('Taco shells', 'Old El Paso', 'Carboidratos', 'unidade', 2, 26, 2.0, 6.0, 17.0, 1.0, 100, 130, true, 'pro', NULL::uuid),
  ('Salsa medium', 'Tostitos', 'Outros', 'g', 32, 32, 0.0, 0.0, 3.0, 0.0, 200, 10, true, 'pro', NULL::uuid),
  ('Black beans organic', 'Goya', 'Proteínas', 'g', 130, 130, 8.0, 1.0, 22.0, 8.0, 460, 120, true, 'pro', NULL::uuid),

  -- ============================================================
  -- MISC / SPECIALTY
  -- ============================================================
  ('Nutella & Go biscuits', 'Nutella', 'Outros', 'unidade', 1, 52, 3.0, 12.0, 32.0, 2.0, 50, 250, true, 'pro', NULL::uuid),
  ('Häagen-Dazs vanilla ice cream', 'Häagen-Dazs', 'Laticínios', 'g', 100, 100, 5.0, 17.0, 21.0, 0.0, 65, 250, true, 'pro', NULL::uuid),
  ('Häagen-Dazs cookies & cream', 'Häagen-Dazs', 'Laticínios', 'g', 100, 100, 5.0, 17.0, 26.0, 0.0, 100, 270, true, 'pro', NULL::uuid),
  ('Ben & Jerry''s Chocolate Fudge Brownie', 'Ben & Jerry''s', 'Laticínios', 'g', 100, 100, 4.0, 14.0, 32.0, 1.0, 70, 260, true, 'pro', NULL::uuid),
  ('Halo Top vanilla bean', 'Halo Top', 'Laticínios', 'g', 100, 100, 5.0, 2.5, 17.0, 5.0, 110, 90, true, 'pro', NULL::uuid)
) AS v(name, brand, category, unit, ref_qty, ref_weight_g, protein_g, fat_g, carbs_g, fiber_g, sodium_mg, calories, is_public, required_tier, doctor_id)
WHERE NOT EXISTS (
  SELECT 1 FROM public.food_library f
  WHERE lower(f.name) = lower(v.name)
    AND lower(coalesce(f.brand, '')) = lower(coalesce(v.brand, ''))
);
