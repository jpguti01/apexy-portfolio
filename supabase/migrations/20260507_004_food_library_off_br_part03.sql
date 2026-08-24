-- food_library — Open Food Facts BR parte 3/3
-- Gerado por scripts/ingest-openfoodfacts-br.mjs
-- Idempotente: WHERE NOT EXISTS por barcode (preferido) ou lower(name)+brand

INSERT INTO public.food_library
  (name, brand, category, unit, ref_qty, ref_weight_g, protein_g, fat_g, carbs_g, fiber_g, sodium_mg, calories, is_public, required_tier, doctor_id, image_url, barcode)
SELECT v.name, v.brand, v.category, v.unit, v.ref_qty, v.ref_weight_g, v.protein_g, v.fat_g, v.carbs_g, v.fiber_g, v.sodium_mg, v.calories, v.is_public, v.required_tier, v.doctor_id, v.image_url, v.barcode
FROM (VALUES
  ('Guaymallen de Oro', 'Guaymallen', 'Outros', 'g', 100, 100, 5.5, 14, 65, 2.5, 273, 403, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/000/007/790/3754/front_es.13.200.jpg', '77903754'),
  ('Bueníssimo', 'Dr. Peanut', 'Outros', 'g', 100, 100, 20, 50, 23.3, 3.3, 28, 587, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/061/920/539/0023/front_pt.3.200.jpg', '0619205390023'),
  ('Rosa branca', 'ROSA BRANCA', 'Carboidratos', 'g', 100, 100, 0, 0, 72, 0, 0, 344, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/202/020/0194/front_pt.10.200.jpg', '7892020200194'),
  ('Iogurte Parcialmente Desnatado Tradicional Vigor Viv 3 Grãos Frasco 170g', 'VIGOR', 'Laticínios', 'g', 100, 100, 2.8, 1.6, 17.1, 1.6, 0, 93, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/662/521/0701/front_pt.3.200.jpg', '7896625210701'),
  ('Queijo de Coalho Espeto Tradicional', 'BALKIS', 'Laticínios', 'g', 100, 100, 16.7, 22.7, 3, 0, 0, 280, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/814/604/0171/front_pt.3.200.jpg', '7898146040171'),
  ('Alpino', 'Nestlé', 'Outros', 'g', 100, 100, 8.1, 34, 53, 2.7, 102, 556, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/100/006/7253/front_es.6.200.jpg', '7891000067253'),
  ('Mac Barilla Rigatoni 500g', 'BARILLA', 'Carboidratos', 'g', 100, 100, 10.9, 1.5, 73.8, 0, 0, 350, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/807/680/893/0896/front_pt.3.200.jpg', '8076808930896'),
  ('Pan Blanco', 'Bauducco', 'Carboidratos', 'g', 100, 100, 8.3, 5, 49, 2.1, 390, 274, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/196/205/6746/front_es.25.200.jpg', '7891962056746'),
  ('Semidesnatado', 'Embaré', 'Laticínios', 'g', 100, 100, 3.1, 1, 4.5, 0, 65, 39, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/625/941/2878/front_pt.3.200.jpg', '7896259412878'),
  ('Zero Lactose Integral', 'Embaré', 'Laticínios', 'g', 100, 100, 6.2, 6, 9.3, 0, 132, 116, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/625/941/6357/front_pt.3.200.jpg', '7896259416357'),
  ('Biscoito de Leite', 'Panco', 'Outros', 'g', 100, 100, 2.3, 3.6, 22, 1.2, 105000, 130, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/120/305/8225/front_pt.13.200.jpg', '7891203058225'),
  ('Filé de Peito de frango Orgânico SEARA', 'Seara', 'Proteínas', 'g', 100, 100, 23, 2, 0, 0, 56, 110, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/490/409/5919/front_pt.6.200.jpg', '7894904095919'),
  ('It Cola 2L', 'It', 'Bebidas', 'g', 100, 100, 0, 0, 7.5, 0, 14, 30, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/837/766/2401/front_pt.3.200.jpg', '7898377662401'),
  ('Queijo Mussarela Fatiado Sadia Soltíssimo 150g', 'SADIA', 'Laticínios', 'g', 100, 100, 24, 24, 2, 0, 427, 320, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/151/559/1939/front_pt.6.200.jpg', '7891515591939'),
  ('Claybom Cremosa com sal', 'Claybom', 'Laticínios', 'g', 100, 100, 0.6, 50, 0, 0, 0, 450, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/151/557/4840/front_pt.3.200.jpg', '7891515574840'),
  ('Manteiga Curral de Minas c/sal', 'Curral de Minas', 'Laticínios', 'g', 100, 100, 0, 81, 0, 0, 0, 717, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/662/730/0462/front_pt.3.200.jpg', '7896627300462'),
  ('Manteiga Gran Mestri Extra c/sal Zero Lactose', 'Gran Mestri', 'Laticínios', 'g', 100, 100, 0, 84, 0, 0, 0, 760, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/890/820/7989/front_pt.3.200.jpg', '7898908207989'),
  ('Aveia em flocos finos', 'Cérelus', 'Carboidratos', 'g', 100, 100, 14, 0, 65, 10, 0, 315, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/660/370/0026/front_en.3.200.jpg', '7896603700026'),
  ('Cup Noodles Verduras', 'Nissin', 'Carboidratos', 'g', 100, 100, 9, 16.4, 64.2, 0, 0, 448, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/107/901/2918/front_en.3.200.jpg', '7891079012918'),
  ('Cup Noodles Seafood', 'Nissin', 'Carboidratos', 'g', 100, 100, 12.3, 15.4, 63.1, 2.8, 0, 440, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/107/901/3281/front_en.3.200.jpg', '7891079013281'),
  ('Alimento De Soja Soft Tofu Agronippo Bandeja 500g', 'YULO TOYS INC', 'Proteínas', 'g', 100, 100, 5.8, 0, 0, 0, 0, 50, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/629/380/2000/front_pt.3.200.jpg', '7896293802000'),
  ('Sobrecoxa De Frango Congelada Sadia 1kg', 'SADIA', 'Refeição', 'g', 100, 100, 17, 14, 0, 0, 0, 194, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/300/043/6725/front_pt.6.200.jpg', '7893000436725'),
  ('Creme de Ricota', 'Cruzília', 'Laticínios', 'g', 100, 100, 7.7, 15, 3.3, 0, 377, 177, true, 'pro', NULL::uuid, NULL, '7898964736911'),
  ('Margarina com sal sabor manteiga', 'Delicata', 'Gorduras', 'g', 100, 100, 0, 60, 0, 0, 660, 540, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/490/492/8989/front_en.3.200.jpg', '7894904928989'),
  ('Queijo cottage', 'Taeq', 'Laticínios', 'g', 100, 100, 15.6, 3.6, 0, 0, 204, 94, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/500/050/7405/front_en.3.200.jpg', '7895000507405'),
  ('Iogurte desnatado com preparado de fruta', 'Danone', 'Laticínios', 'g', 100, 100, 5.4, 0, 8, 0, 64, 54, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/102/512/1251/front_pt.11.200.jpg', '7891025121251'),
  ('Whey Chocolate', 'Italac', 'Bebidas', 'g', 100, 100, 6, 0.3, 5.2, 0.7, 110, 47, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/808/064/2882/front_en.4.200.jpg', '7898080642882'),
  ('Iogurte natural zero lactose', 'Nestlé', 'Laticínios', 'g', 100, 100, 4, 4.1, 5, 0, 75, 74, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/100/039/3536/front_en.4.200.jpg', '7891000393536'),
  ('Leite UHT Desnatado', 'Camponesa', 'Laticínios', 'g', 100, 100, 7, 0, 4.6, 0, 92, 48, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/625/942/1719/front_pt.11.200.jpg', '7896259421719'),
  ('Farofa de Mandioca sabor Bacon', 'Pinduca', 'Outros', 'g', 100, 100, 0, 12.3, 71.4, 7.7, 994, 403, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/601/591/1744/front_en.3.200.jpg', '7896015911744'),
  ('Evolution Coffee', 'Termo Coffee', 'Bebidas', 'g', 100, 100, 6, 16, 68, 0, 62, 390, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/079/819/006/1023/front_pt.5.200.jpg', '0798190061023'),
  ('Sagu', 'Pinduca', 'Legumes', 'g', 100, 100, 0, 0, 89, 0.9, 1, 356, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/601/596/0001/front_en.3.200.jpg', '7896015960001'),
  ('Granola zero acucar', 'WS', 'Outros', 'g', 100, 100, 15, 14, 60, 10, 40, 415, true, 'pro', NULL::uuid, NULL, '7898928727306'),
  ('Biscoito termogênico sem glúten', 'Natural life', 'Outros', 'g', 100, 100, 2, 20.7, 66.7, 5.3, 0, 463, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/625/606/5688/front_es.5.200.jpg', '7896256065688'),
  ('Granola Soja, Cacau e Linhaça', 'Qualitâ', 'Outros', 'g', 100, 100, 10.5, 2.5, 70, 7.5, 118, 345, true, 'pro', NULL::uuid, NULL, '7895000471638'),
  ('Pasta de amendoim', 'Santo Antônio', 'Outros', 'g', 100, 100, 4, 7.4, 2.4, 1, 0, 85, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/768/592/0234/front_en.3.200.jpg', '7897685920234'),
  ('Leite UHT Quissamã Integral', 'Quissamã', 'Laticínios', 'g', 100, 100, 6, 6.2, 9.4, 0, 127000, 117, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/699/177/0502/front_pt.6.200.jpg', '7896991770502'),
  ('Creme de avelã', 'Ritter', 'Outros', 'g', 100, 100, 4.5, 34.5, 55, 3, 39, 555, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/610/480/6203/front_pt.11.200.jpg', '7896104806203'),
  ('Whey 100% Pure Chocolate', 'Integralmedica', 'Suplementos', 'g', 100, 100, 66.7, 6.7, 20, 0, 207, 403, true, 'pro', NULL::uuid, NULL, '7896311709991'),
  ('Artesano Pão Para Hambúrguer Original', 'Pullman', 'Carboidratos', 'g', 100, 100, 9.6, 2.6, 52, 2.8, 386, 274, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/600/231/1601/front_pt.3.200.jpg', '7896002311601'),
  ('CREME DE RICOTA ATILATTE 170G', 'ATILATTE', 'Laticínios', 'g', 100, 100, 8.7, 16.3, 4, 0, 310, 197, true, 'pro', NULL::uuid, NULL, '7897277705300'),
  ('Bolacha 7capas', 'Rei das Bolachas', 'Outros', 'g', 100, 100, 2.1, 2.8, 22, 0.6, 0, 120, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/948/004/0100/front_en.3.200.jpg', '7899480040100'),
  ('Paçoca', 'Riquita', 'Outros', 'g', 100, 100, 2.6, 4.3, 7.1, 0, 0, 78, true, 'pro', NULL::uuid, NULL, '7898946780338'),
  ('Sorvete de Torta de Limão', 'Ice Nice', 'Outros', 'g', 100, 100, 2.6, 16.7, 33.3, 0.1, 0, 292, true, 'pro', NULL::uuid, NULL, '7898940814282'),
  ('Ravioli Carne', 'Rana', 'Refeição', 'g', 100, 100, 15, 7.8, 30, 2.4, 560, 250, true, 'pro', NULL::uuid, NULL, '8001665726023'),
  ('Requeijão Cremoso Light', 'Sabor & Vida', 'Laticínios', 'g', 100, 100, 13.3, 12, 5.3, 0, 497, 183, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/746/940/1065/front_pt.3.200.jpg', '7897469401065'),
  ('Dark Bar Chocolate Meio Amargo com Castanhas', 'Darness', 'Suplementos', 'g', 100, 100, 28.9, 15.6, 37.8, 6.6, 110, 373, true, 'pro', NULL::uuid, NULL, '7896311762552'),
  ('Creme de ricota light', 'Bimbo', 'Laticínios', 'g', 100, 100, 13.3, 6.7, 0, 0, 0, 120, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/836/043/2073/front_en.3.200.jpg', '7898360432073'),
  ('PIPPOS CHURRASCO', 'São Bráz', 'Outros', 'g', 100, 100, 3.5, 33, 47, 3.1, 0, 506, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/789/109/106/1932/front_en.3.200.jpg', '7891091061932'),
  ('Talento Diet Avelãs', 'Garoto', 'Outros', 'g', 100, 100, 7.9, 39, 46, 3.5, 0, 501, true, 'pro', NULL::uuid, 'https://images.openfoodfacts.org/images/products/000/007/891/7125/front_en.4.200.jpg', '78917125')
) AS v(name, brand, category, unit, ref_qty, ref_weight_g, protein_g, fat_g, carbs_g, fiber_g, sodium_mg, calories, is_public, required_tier, doctor_id, image_url, barcode)
WHERE NOT EXISTS (
  SELECT 1 FROM public.food_library f
  WHERE (v.barcode IS NOT NULL AND f.barcode = v.barcode)
     OR (lower(f.name) = lower(v.name) AND lower(coalesce(f.brand, '')) = lower(coalesce(v.brand, '')))
);
