-- food_library — Batch 3 PRO: expansão de marcas brasileiras
-- Idempotente via sentinel próprio (checa marca 'Powerade' que não existe nos batches anteriores).
-- Foco: refrigerantes/sucos faltantes, peixes em conserva, iogurtes gregos/proteicos, leites UHT,
-- mais wheys, mais chocolates/balas/biscoitos, mais snacks e congelados.
--
-- Macros: P (proteína), L (lipídeo), C (carboidrato) em g por porção padrão.
-- kcal segue P*4 + C*4 + L*9 com pequena tolerância de rótulo.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.food_library
    WHERE is_public = true AND brand = 'Powerade'
  ) THEN
    RAISE NOTICE 'food_library batch 3 já aplicado, pulando.';
    RETURN;
  END IF;

  INSERT INTO public.food_library
    (name, brand, category, unit, ref_qty, ref_weight_g, protein_g, fat_g, carbs_g, fiber_g, sodium_mg, calories, is_public, required_tier, doctor_id)
  VALUES
    -- ============================================================
    -- LATICÍNIOS / IOGURTES / LEITES UHT
    -- ============================================================
    ('Iogurte grego natural', 'Vigor', 'Laticínios', 'g', 100, 100, 5.5, 3.5, 11.0, 0.0, 50, 97, true, 'pro', NULL),
    ('Iogurte grego morango', 'Vigor', 'Laticínios', 'g', 100, 100, 4.5, 3.0, 14.0, 0.0, 50, 101, true, 'pro', NULL),
    ('Iogurte grego natural', 'Danone', 'Laticínios', 'g', 100, 100, 5.0, 3.0, 12.0, 0.0, 55, 95, true, 'pro', NULL),
    ('Iogurte grego zero', 'Danone', 'Laticínios', 'g', 100, 100, 8.0, 0.0, 5.5, 0.0, 60, 54, true, 'pro', NULL),
    ('Iogurte grego natural', 'Itambé', 'Laticínios', 'g', 100, 100, 5.2, 3.2, 11.5, 0.0, 50, 96, true, 'pro', NULL),
    ('Iogurte proteico Whey natural', 'Piracanjuba', 'Laticínios', 'ml', 250, 250, 25.0, 0.5, 6.0, 0.0, 130, 128, true, 'pro', NULL),
    ('Iogurte proteico Whey morango', 'Piracanjuba', 'Laticínios', 'ml', 250, 250, 25.0, 0.5, 7.0, 0.0, 130, 132, true, 'pro', NULL),
    ('Iogurte natural integral', 'Itambé', 'Laticínios', 'g', 170, 170, 5.5, 4.0, 8.5, 0.0, 80, 92, true, 'pro', NULL),
    ('Iogurte natural desnatado', 'Itambé', 'Laticínios', 'g', 170, 170, 6.0, 0.2, 9.5, 0.0, 80, 64, true, 'pro', NULL),
    ('Yakult original', 'Yakult', 'Laticínios', 'ml', 80, 80, 1.2, 0.0, 14.0, 0.0, 20, 61, true, 'pro', NULL),
    ('Yakult Light 40', 'Yakult', 'Laticínios', 'ml', 80, 80, 1.2, 0.0, 8.0, 0.0, 20, 37, true, 'pro', NULL),
    ('Toddynho chocolate', 'Toddynho', 'Bebidas', 'ml', 200, 200, 3.0, 1.5, 22.0, 0.4, 90, 114, true, 'pro', NULL),
    ('Nescau Prontinho', 'Nescau', 'Bebidas', 'ml', 200, 200, 5.0, 3.0, 24.0, 0.0, 90, 143, true, 'pro', NULL),
    ('Leite UHT integral', 'Itambé', 'Laticínios', 'ml', 200, 200, 6.4, 6.4, 9.6, 0.0, 100, 122, true, 'pro', NULL),
    ('Leite UHT desnatado', 'Itambé', 'Laticínios', 'ml', 200, 200, 6.4, 0.4, 9.6, 0.0, 100, 67, true, 'pro', NULL),
    ('Leite UHT integral', 'Parmalat', 'Laticínios', 'ml', 200, 200, 6.4, 6.4, 9.6, 0.0, 100, 122, true, 'pro', NULL),
    ('Leite UHT zero lactose', 'Piracanjuba', 'Laticínios', 'ml', 200, 200, 6.4, 6.4, 9.0, 0.0, 100, 119, true, 'pro', NULL),
    ('Leite UHT semidesnatado', 'Piracanjuba', 'Laticínios', 'ml', 200, 200, 6.4, 3.4, 9.6, 0.0, 100, 95, true, 'pro', NULL),
    ('Leite UHT integral', 'Italac', 'Laticínios', 'ml', 200, 200, 6.4, 6.4, 9.6, 0.0, 100, 122, true, 'pro', NULL),
    ('Leite condensado tradicional', 'Moça', 'Laticínios', 'g', 30, 30, 2.4, 2.6, 17.0, 0.0, 12, 101, true, 'pro', NULL),
    ('Creme de leite UHT', 'Nestlé', 'Laticínios', 'g', 30, 30, 0.7, 6.0, 1.4, 0.0, 18, 62, true, 'pro', NULL),
    ('Doce de leite cremoso', 'Itambé', 'Laticínios', 'g', 20, 20, 1.4, 1.5, 12.0, 0.0, 30, 67, true, 'pro', NULL),
    ('Doce de leite cremoso', 'Viçosa', 'Laticínios', 'g', 20, 20, 1.4, 1.6, 12.0, 0.0, 30, 68, true, 'pro', NULL),
    ('Iogurte natural integral', 'Verde Campo', 'Laticínios', 'g', 170, 170, 5.5, 4.0, 8.5, 0.0, 80, 92, true, 'pro', NULL),
    ('Iogurte zero lactose proteína', 'Verde Campo', 'Laticínios', 'g', 170, 170, 13.0, 0.0, 7.5, 0.0, 100, 82, true, 'pro', NULL),

    -- ============================================================
    -- CARNES / EMBUTIDOS
    -- ============================================================
    ('Linguiça calabresa', 'Sadia', 'Proteínas', 'g', 50, 50, 8.0, 11.0, 0.5, 0.0, 480, 133, true, 'pro', NULL),
    ('Bacon fatiado', 'Sadia', 'Proteínas', 'g', 30, 30, 4.0, 12.0, 0.0, 0.0, 280, 124, true, 'pro', NULL),
    ('Salaminho italiano', 'Sadia', 'Proteínas', 'fatia', 4, 30, 7.0, 11.0, 0.5, 0.0, 350, 130, true, 'pro', NULL),
    ('Mortadela tradicional', 'Sadia', 'Proteínas', 'fatia', 2, 30, 3.6, 5.0, 1.0, 0.0, 350, 64, true, 'pro', NULL),
    ('Mortadela ouro', 'Aurora', 'Proteínas', 'fatia', 2, 30, 4.5, 5.5, 1.0, 0.0, 360, 71, true, 'pro', NULL),
    ('Salame tipo italiano', 'Aurora', 'Proteínas', 'fatia', 4, 30, 8.0, 11.0, 0.5, 0.0, 380, 133, true, 'pro', NULL),
    ('Copa lombo defumada', 'Aurora', 'Proteínas', 'fatia', 2, 30, 6.0, 4.5, 0.4, 0.0, 320, 67, true, 'pro', NULL),
    ('Salsicha hot dog', 'Perdigão', 'Proteínas', 'unidade', 1, 50, 6.5, 11.5, 1.5, 0.0, 580, 137, true, 'pro', NULL),
    ('Hambúrguer carne bovina', 'Perdigão', 'Proteínas', 'unidade', 1, 56, 9.0, 11.0, 2.0, 0.0, 290, 143, true, 'pro', NULL),
    ('Future Burger Carne Vegetal', 'Fazenda Futuro', 'Proteínas', 'unidade', 1, 113, 22.0, 9.5, 7.0, 3.0, 460, 202, true, 'pro', NULL),
    ('Future Frango Vegetal', 'Fazenda Futuro', 'Proteínas', 'g', 100, 100, 18.0, 6.0, 8.0, 4.0, 380, 158, true, 'pro', NULL),
    ('Hambúrguer Vegan Burger', 'Vegan Way', 'Proteínas', 'unidade', 1, 113, 18.0, 8.0, 12.0, 4.0, 360, 192, true, 'pro', NULL),

    -- ============================================================
    -- ENLATADOS / PEIXES / CONSERVAS
    -- ============================================================
    ('Atum em água sólido', 'Gomes da Costa', 'Proteínas', 'g', 100, 100, 26.0, 1.0, 0.0, 0.0, 380, 113, true, 'pro', NULL),
    ('Atum em óleo sólido', 'Gomes da Costa', 'Proteínas', 'g', 100, 100, 25.0, 8.0, 0.0, 0.0, 380, 172, true, 'pro', NULL),
    ('Sardinha em óleo', 'Gomes da Costa', 'Proteínas', 'g', 100, 100, 22.0, 12.0, 0.0, 0.0, 480, 196, true, 'pro', NULL),
    ('Sardinha em molho de tomate', 'Gomes da Costa', 'Proteínas', 'g', 100, 100, 20.0, 9.0, 3.0, 0.4, 480, 173, true, 'pro', NULL),
    ('Atum sólido em água', '88', 'Proteínas', 'g', 100, 100, 26.5, 1.0, 0.0, 0.0, 350, 115, true, 'pro', NULL),
    ('Sardinha em óleo', 'Coqueiro', 'Proteínas', 'g', 100, 100, 22.0, 12.0, 0.0, 0.0, 480, 196, true, 'pro', NULL),
    ('Atum ralado em água', 'Coqueiro', 'Proteínas', 'g', 100, 100, 25.5, 1.2, 0.0, 0.0, 380, 113, true, 'pro', NULL),
    ('Milho verde em conserva', 'Quero', 'Carboidratos', 'g', 100, 100, 3.0, 1.0, 17.0, 3.0, 240, 89, true, 'pro', NULL),
    ('Ervilha em conserva', 'Quero', 'Proteínas', 'g', 100, 100, 5.0, 0.5, 12.0, 4.0, 280, 73, true, 'pro', NULL),
    ('Seleta de legumes', 'Quero', 'Legumes', 'g', 100, 100, 2.5, 0.5, 9.0, 3.0, 270, 51, true, 'pro', NULL),
    ('Palmito pupunha em conserva', 'Quero', 'Legumes', 'g', 100, 100, 2.4, 0.5, 4.0, 2.5, 660, 30, true, 'pro', NULL),
    ('Azeitona verde sem caroço', 'La Violetera', 'Gorduras', 'g', 30, 30, 0.3, 3.5, 0.6, 1.0, 540, 35, true, 'pro', NULL),
    ('Azeitona preta sem caroço', 'La Violetera', 'Gorduras', 'g', 30, 30, 0.3, 3.0, 0.6, 1.0, 540, 30, true, 'pro', NULL),

    -- ============================================================
    -- CEREAIS MATINAIS
    -- ============================================================
    ('Sucrilhos chocolate', 'Kellogg''s', 'Carboidratos', 'g', 30, 30, 1.6, 1.0, 25.0, 0.6, 175, 116, true, 'pro', NULL),
    ('Choco Krispies', 'Kellogg''s', 'Carboidratos', 'g', 30, 30, 1.5, 1.0, 25.5, 1.5, 175, 117, true, 'pro', NULL),
    ('Corn Flakes original', 'Kellogg''s', 'Carboidratos', 'g', 30, 30, 2.0, 0.0, 26.0, 0.6, 200, 112, true, 'pro', NULL),
    ('Crunch chocolate', 'Nestlé', 'Carboidratos', 'g', 30, 30, 1.5, 1.0, 25.0, 0.6, 130, 115, true, 'pro', NULL),
    ('Cheerios mel', 'Nestlé', 'Carboidratos', 'g', 30, 30, 2.4, 1.0, 24.0, 1.6, 130, 115, true, 'pro', NULL),
    ('Snow Flakes', 'Nestlé', 'Carboidratos', 'g', 30, 30, 1.6, 0.5, 25.5, 0.6, 145, 113, true, 'pro', NULL),

    -- ============================================================
    -- PÃES / PANIFICAÇÃO
    -- ============================================================
    ('Pão de forma 100% integral', 'Wickbold', 'Carboidratos', 'fatia', 2, 50, 4.5, 1.6, 22.5, 3.5, 220, 122, true, 'pro', NULL),
    ('Pão Smart Linhaça', 'Wickbold', 'Carboidratos', 'fatia', 2, 50, 6.0, 2.5, 18.0, 4.0, 230, 119, true, 'pro', NULL),
    ('Pão de forma branco', 'Pullman', 'Carboidratos', 'fatia', 2, 50, 4.5, 1.5, 26.0, 1.2, 280, 138, true, 'pro', NULL),
    ('Pão de forma 12 grãos', 'Pullman', 'Carboidratos', 'fatia', 2, 50, 5.0, 2.0, 22.0, 3.0, 250, 126, true, 'pro', NULL),
    ('Pão de forma integral', 'Plus Vita', 'Carboidratos', 'fatia', 2, 50, 5.0, 1.8, 24.0, 3.0, 250, 134, true, 'pro', NULL),
    ('Bisnaguinha tradicional', 'Pullman', 'Carboidratos', 'unidade', 2, 30, 2.6, 2.4, 17.0, 0.6, 130, 99, true, 'pro', NULL),
    ('Pão sírio integral', 'Plus Vita', 'Carboidratos', 'unidade', 1, 50, 5.5, 1.0, 27.0, 3.0, 280, 139, true, 'pro', NULL),
    ('Pão australiano', 'Bauducco', 'Carboidratos', 'fatia', 2, 50, 4.5, 2.0, 26.0, 1.5, 270, 140, true, 'pro', NULL),
    ('Panettone tradicional', 'Bauducco', 'Carboidratos', 'g', 80, 80, 6.4, 8.0, 40.0, 1.6, 175, 258, true, 'pro', NULL),
    ('Pão de queijo congelado tradicional', 'Casa do Pão de Queijo', 'Carboidratos', 'unidade', 1, 25, 1.8, 5.0, 8.5, 0.3, 110, 86, true, 'pro', NULL),

    -- ============================================================
    -- CHOCOLATES / DOCES
    -- ============================================================
    ('Hershey''s Milk Chocolate', 'Hershey''s', 'Gorduras', 'g', 25, 25, 1.5, 7.5, 14.0, 0.4, 30, 130, true, 'pro', NULL),
    ('Hershey''s Cookies n Creme', 'Hershey''s', 'Gorduras', 'g', 25, 25, 1.5, 7.5, 15.0, 0.0, 35, 134, true, 'pro', NULL),
    ('Milka Alpine Milk', 'Milka', 'Gorduras', 'g', 25, 25, 1.6, 7.5, 14.5, 0.4, 25, 132, true, 'pro', NULL),
    ('Toblerone original', 'Toblerone', 'Gorduras', 'g', 25, 25, 1.4, 7.0, 15.0, 0.5, 25, 128, true, 'pro', NULL),
    ('Suflair ao leite', 'Nestlé', 'Gorduras', 'g', 25, 25, 1.6, 7.5, 13.5, 0.4, 25, 128, true, 'pro', NULL),
    ('Charge crocante', 'Nestlé', 'Gorduras', 'unidade', 1, 40, 2.0, 9.5, 26.0, 0.5, 50, 197, true, 'pro', NULL),
    ('Crocante Bauducco', 'Bauducco', 'Gorduras', 'unidade', 1, 18, 1.0, 4.0, 11.0, 0.4, 20, 84, true, 'pro', NULL),
    ('Bombom Lindor ao leite', 'Lindt', 'Gorduras', 'unidade', 1, 12.5, 1.0, 5.5, 6.0, 0.0, 8, 78, true, 'pro', NULL),
    ('Bombom sortido caixa', 'Garoto', 'Gorduras', 'unidade', 2, 30, 1.5, 6.5, 18.0, 0.5, 30, 137, true, 'pro', NULL),
    ('Beijinho gourmet', 'Cacau Show', 'Gorduras', 'unidade', 1, 18, 1.0, 4.0, 11.5, 0.5, 15, 86, true, 'pro', NULL),
    ('Trufa branca', 'Cacau Show', 'Gorduras', 'unidade', 1, 22, 1.5, 6.0, 13.5, 0.0, 18, 114, true, 'pro', NULL),
    ('Brigadeiro de colher', 'Cacau Show', 'Gorduras', 'g', 30, 30, 1.8, 5.0, 18.0, 0.4, 25, 124, true, 'pro', NULL),
    ('Tortuguita ao leite', 'Arcor', 'Gorduras', 'unidade', 1, 15.5, 0.6, 4.5, 9.5, 0.0, 25, 81, true, 'pro', NULL),
    ('Negresco recheado', 'Nestlé', 'Carboidratos', 'g', 30, 30, 1.5, 6.0, 19.0, 0.4, 95, 136, true, 'pro', NULL),
    ('Bono morango', 'Nestlé', 'Carboidratos', 'g', 30, 30, 1.6, 5.0, 21.0, 0.4, 120, 135, true, 'pro', NULL),
    ('Trakinas chocolate', 'Mondelez', 'Carboidratos', 'g', 30, 30, 1.6, 6.5, 19.5, 0.5, 130, 142, true, 'pro', NULL),
    ('Passatempo recheado chocolate', 'Nestlé', 'Carboidratos', 'g', 30, 30, 1.5, 5.5, 20.5, 0.4, 100, 138, true, 'pro', NULL),
    ('Leite Moça doce de leite', 'Moça', 'Laticínios', 'g', 20, 20, 1.4, 1.6, 12.5, 0.0, 30, 70, true, 'pro', NULL),

    -- ============================================================
    -- BALAS / GOMINHAS / CHICLETES
    -- ============================================================
    ('Halls menta extra forte', 'Halls', 'Carboidratos', 'unidade', 1, 3.5, 0.0, 0.0, 3.5, 0.0, 1, 14, true, 'pro', NULL),
    ('Trident menta sem açúcar', 'Trident', 'Carboidratos', 'unidade', 1, 1.4, 0.0, 0.0, 1.0, 0.0, 0, 4, true, 'pro', NULL),
    ('Mentos menta', 'Mentos', 'Carboidratos', 'unidade', 1, 3, 0.0, 0.0, 3.0, 0.0, 0, 12, true, 'pro', NULL),
    ('Tic Tac menta', 'Ferrero', 'Carboidratos', 'unidade', 1, 0.5, 0.0, 0.0, 0.5, 0.0, 0, 2, true, 'pro', NULL),
    ('Fini Beijos morango', 'Fini', 'Carboidratos', 'g', 25, 25, 2.0, 0.0, 19.5, 0.0, 5, 86, true, 'pro', NULL),
    ('Pirulito Pop Up', 'Pop Up', 'Carboidratos', 'unidade', 1, 12, 0.0, 0.0, 12.0, 0.0, 1, 48, true, 'pro', NULL),
    ('Paçoca rolha', 'Paçoquita', 'Gorduras', 'unidade', 1, 18, 4.0, 5.0, 11.0, 1.5, 5, 105, true, 'pro', NULL),

    -- ============================================================
    -- BEBIDAS — REFRIGERANTES / SUCOS / ENERGÉTICOS / CHÁS
    -- ============================================================
    ('Sprite tradicional', 'Sprite', 'Bebidas', 'ml', 350, 350, 0.0, 0.0, 36.0, 0.0, 25, 144, true, 'pro', NULL),
    ('Fanta laranja', 'Fanta', 'Bebidas', 'ml', 350, 350, 0.0, 0.0, 38.0, 0.0, 30, 152, true, 'pro', NULL),
    ('Fanta uva', 'Fanta', 'Bebidas', 'ml', 350, 350, 0.0, 0.0, 38.0, 0.0, 30, 152, true, 'pro', NULL),
    ('Pepsi tradicional', 'Pepsi', 'Bebidas', 'ml', 350, 350, 0.0, 0.0, 37.5, 0.0, 35, 150, true, 'pro', NULL),
    ('Pepsi Black sem açúcar', 'Pepsi', 'Bebidas', 'ml', 350, 350, 0.0, 0.0, 0.0, 0.0, 35, 0, true, 'pro', NULL),
    ('Guaraná Antarctica original', 'Guaraná Antarctica', 'Bebidas', 'ml', 350, 350, 0.0, 0.0, 36.0, 0.0, 35, 144, true, 'pro', NULL),
    ('Guaraná Antarctica Zero', 'Guaraná Antarctica', 'Bebidas', 'ml', 350, 350, 0.0, 0.0, 0.0, 0.0, 35, 0, true, 'pro', NULL),
    ('Soda limonada Antarctica', 'Antarctica', 'Bebidas', 'ml', 350, 350, 0.0, 0.0, 36.0, 0.0, 30, 144, true, 'pro', NULL),
    ('Schin Guaraná', 'Schin', 'Bebidas', 'ml', 350, 350, 0.0, 0.0, 35.0, 0.0, 30, 140, true, 'pro', NULL),
    ('Mate Leão pronto natural', 'Mate Leão', 'Bebidas', 'ml', 300, 300, 0.0, 0.0, 24.0, 0.0, 15, 96, true, 'pro', NULL),
    ('Mate Leão pronto pêssego', 'Mate Leão', 'Bebidas', 'ml', 300, 300, 0.0, 0.0, 22.0, 0.0, 15, 88, true, 'pro', NULL),
    ('Lipton chá gelado pêssego', 'Lipton', 'Bebidas', 'ml', 300, 300, 0.0, 0.0, 22.5, 0.0, 30, 90, true, 'pro', NULL),
    ('Lipton chá gelado limão', 'Lipton', 'Bebidas', 'ml', 300, 300, 0.0, 0.0, 22.5, 0.0, 30, 90, true, 'pro', NULL),
    ('Powerade Mountain Blast', 'Powerade', 'Bebidas', 'ml', 500, 500, 0.0, 0.0, 30.0, 0.0, 250, 120, true, 'pro', NULL),
    ('Powerade limão', 'Powerade', 'Bebidas', 'ml', 500, 500, 0.0, 0.0, 30.0, 0.0, 250, 120, true, 'pro', NULL),
    ('Tang em pó laranja', 'Tang', 'Bebidas', 'g', 25, 25, 0.0, 0.0, 22.0, 0.0, 60, 88, true, 'pro', NULL),
    ('Suco Maguary maracujá', 'Maguary', 'Bebidas', 'ml', 200, 200, 0.4, 0.2, 17.0, 0.4, 10, 72, true, 'pro', NULL),
    ('Suco Hi-C laranja', 'Hi-C', 'Bebidas', 'ml', 200, 200, 0.4, 0.2, 23.0, 0.0, 10, 95, true, 'pro', NULL),
    ('AdeS Soja maçã', 'AdeS', 'Bebidas', 'ml', 200, 200, 1.6, 1.4, 18.0, 0.4, 30, 91, true, 'pro', NULL),
    ('AdeS Soja morango', 'AdeS', 'Bebidas', 'ml', 200, 200, 1.6, 1.4, 18.0, 0.4, 30, 91, true, 'pro', NULL),
    ('Leite vegetal castanha do Pará', 'A Tal da Castanha', 'Bebidas', 'ml', 200, 200, 1.4, 3.0, 9.0, 0.4, 65, 69, true, 'pro', NULL),
    ('Leite de amêndoas zero açúcar', 'Almond Breeze', 'Bebidas', 'ml', 200, 200, 1.0, 2.5, 1.0, 0.6, 90, 31, true, 'pro', NULL),
    ('Energético Baly tradicional', 'Baly', 'Bebidas', 'ml', 250, 250, 0.0, 0.0, 27.0, 0.0, 100, 108, true, 'pro', NULL),
    ('Reign Total Body Fuel', 'Reign', 'Bebidas', 'ml', 473, 473, 0.0, 0.0, 0.0, 0.0, 95, 10, true, 'pro', NULL),

    -- ============================================================
    -- SUPLEMENTOS / WHEYS / TERMOGÊNICOS
    -- ============================================================
    ('Hi-Whey Protein 3W', 'Integralmédica', 'Suplementos', 'g', 30, 30, 24.0, 1.5, 2.5, 0.0, 75, 122, true, 'pro', NULL),
    ('Whey 100% Pure Iso', 'Black Skull', 'Suplementos', 'g', 30, 30, 27.0, 0.5, 1.0, 0.0, 60, 117, true, 'pro', NULL),
    ('Whey Iridium Labz', 'Iridium', 'Suplementos', 'g', 30, 30, 24.5, 1.5, 2.0, 0.0, 65, 119, true, 'pro', NULL),
    ('Whey Body Action 100%', 'Body Action', 'Suplementos', 'g', 30, 30, 23.0, 2.0, 2.5, 0.0, 75, 121, true, 'pro', NULL),
    ('Caseína Probiótica', 'Probiótica', 'Suplementos', 'g', 30, 30, 24.0, 0.5, 2.5, 0.0, 200, 111, true, 'pro', NULL),
    ('Caseína Casein Pro', 'Growth', 'Suplementos', 'g', 30, 30, 24.0, 0.5, 2.0, 0.0, 200, 109, true, 'pro', NULL),
    ('Maltodextrina', 'Growth', 'Suplementos', 'g', 30, 30, 0.0, 0.0, 28.0, 0.0, 1, 112, true, 'pro', NULL),
    ('Dextrose pura', 'Growth', 'Suplementos', 'g', 30, 30, 0.0, 0.0, 30.0, 0.0, 1, 120, true, 'pro', NULL),
    ('Hipercalórico Massa Mass', 'Atlhetica Nutrition', 'Suplementos', 'g', 100, 100, 18.0, 4.0, 70.0, 1.0, 200, 388, true, 'pro', NULL),
    ('Termogênico Lipo 6 Black', 'Nutrex', 'Suplementos', 'g', 1, 1, 0.0, 0.0, 0.0, 0.0, 0, 0, true, 'pro', NULL),
    ('Termogênico Black Mamba', 'Innovative Labs', 'Suplementos', 'g', 1, 1, 0.0, 0.0, 0.0, 0.0, 0, 0, true, 'pro', NULL),
    ('Multivitamínico Centrum Adulto', 'Centrum', 'Suplementos', 'unidade', 1, 1, 0.0, 0.0, 0.0, 0.0, 0, 0, true, 'pro', NULL),
    ('Vitamina D3 2000 UI', 'Vitafor', 'Suplementos', 'unidade', 1, 1, 0.0, 0.0, 0.0, 0.0, 0, 0, true, 'pro', NULL),
    ('Ômega 3 1000mg', 'Sundown', 'Suplementos', 'unidade', 1, 1.5, 0.0, 1.0, 0.0, 0.0, 0, 9, true, 'pro', NULL),
    ('Colágeno hidrolisado verisol', 'Vitafor', 'Suplementos', 'g', 10, 10, 9.0, 0.0, 0.0, 0.0, 30, 36, true, 'pro', NULL),

    -- ============================================================
    -- SALGADINHOS / SNACKS
    -- ============================================================
    ('Cebolitos', 'Elma Chips', 'Carboidratos', 'g', 25, 25, 1.5, 7.0, 14.5, 0.5, 280, 127, true, 'pro', NULL),
    ('Fandangos presunto', 'Elma Chips', 'Carboidratos', 'g', 25, 25, 1.0, 7.5, 14.0, 0.5, 240, 128, true, 'pro', NULL),
    ('Cheetos Onda requeijão', 'Elma Chips', 'Carboidratos', 'g', 25, 25, 1.5, 7.0, 14.0, 0.5, 230, 125, true, 'pro', NULL),
    ('Doritos sabor pizza', 'Elma Chips', 'Carboidratos', 'g', 25, 25, 1.5, 7.0, 15.0, 1.0, 200, 129, true, 'pro', NULL),
    ('Ruffles cebola e salsa', 'Elma Chips', 'Carboidratos', 'g', 25, 25, 1.0, 8.0, 14.5, 1.0, 130, 134, true, 'pro', NULL),
    ('Ruffles bacon', 'Elma Chips', 'Carboidratos', 'g', 25, 25, 1.0, 8.0, 14.0, 1.0, 180, 132, true, 'pro', NULL),
    ('Lays original', 'Lays', 'Carboidratos', 'g', 25, 25, 1.5, 8.0, 14.0, 1.0, 160, 134, true, 'pro', NULL),
    ('Pringles cheddar', 'Pringles', 'Carboidratos', 'g', 25, 25, 1.5, 8.0, 14.0, 1.0, 160, 134, true, 'pro', NULL),
    ('Pringles sour cream', 'Pringles', 'Carboidratos', 'g', 25, 25, 1.5, 8.0, 14.0, 1.0, 160, 134, true, 'pro', NULL),
    ('Torcida pimenta mexicana', 'Torcida', 'Carboidratos', 'g', 30, 30, 2.0, 7.5, 18.5, 1.0, 240, 150, true, 'pro', NULL),
    ('Pipoca microondas manteiga', 'Yoki', 'Carboidratos', 'g', 30, 30, 2.5, 6.0, 19.0, 3.0, 230, 140, true, 'pro', NULL),
    ('Salgadinho de soja crocante', 'Belive', 'Suplementos', 'g', 25, 25, 7.5, 2.5, 11.0, 2.0, 150, 96, true, 'pro', NULL),

    -- ============================================================
    -- CONGELADOS / PRATOS PRONTOS
    -- ============================================================
    ('Pizza calabresa congelada', 'Perdigão', 'Carboidratos', 'g', 130, 130, 11.5, 9.5, 30.5, 1.5, 720, 254, true, 'pro', NULL),
    ('Pizza muçarela congelada', 'Perdigão', 'Carboidratos', 'g', 130, 130, 11.0, 7.0, 33.0, 1.5, 580, 239, true, 'pro', NULL),
    ('Lasanha 4 queijos', 'Sadia', 'Carboidratos', 'g', 350, 350, 15.0, 11.0, 36.0, 2.5, 950, 303, true, 'pro', NULL),
    ('Frango à parmegiana', 'Sadia', 'Proteínas', 'g', 200, 200, 22.0, 14.0, 18.0, 1.0, 720, 286, true, 'pro', NULL),
    ('Picadinho de carne pronto', 'Swift', 'Proteínas', 'g', 250, 250, 22.0, 12.0, 20.0, 1.5, 850, 276, true, 'pro', NULL),
    ('Marmita carne moída batata doce', 'Liv Up', 'Proteínas', 'g', 350, 350, 28.0, 9.0, 40.0, 5.0, 480, 353, true, 'pro', NULL),
    ('Bowl carne com arroz integral', 'Boali', 'Proteínas', 'g', 350, 350, 30.0, 10.0, 40.0, 4.0, 580, 370, true, 'pro', NULL),
    ('Marmita fitness frango brócolis', 'Healthy Foods', 'Proteínas', 'g', 350, 350, 30.0, 6.0, 40.0, 5.0, 480, 334, true, 'pro', NULL),

    -- ============================================================
    -- ÓLEOS / AZEITES / VINAGRES
    -- ============================================================
    ('Azeite extra virgem', 'Borges', 'Gorduras', 'ml', 10, 10, 0.0, 9.0, 0.0, 0.0, 0, 81, true, 'pro', NULL),
    ('Azeite extra virgem', 'Andorinha', 'Gorduras', 'ml', 10, 10, 0.0, 9.0, 0.0, 0.0, 0, 81, true, 'pro', NULL),
    ('Azeite extra virgem', 'Gallo', 'Gorduras', 'ml', 10, 10, 0.0, 9.0, 0.0, 0.0, 0, 81, true, 'pro', NULL),
    ('Azeite extra virgem', 'Carbonell', 'Gorduras', 'ml', 10, 10, 0.0, 9.0, 0.0, 0.0, 0, 81, true, 'pro', NULL),
    ('Óleo de coco extra virgem', 'Copra', 'Gorduras', 'ml', 10, 10, 0.0, 9.5, 0.0, 0.0, 0, 86, true, 'pro', NULL),
    ('Óleo de soja refinado', 'Liza', 'Gorduras', 'ml', 10, 10, 0.0, 9.0, 0.0, 0.0, 0, 81, true, 'pro', NULL),
    ('Óleo de soja refinado', 'Soya', 'Gorduras', 'ml', 10, 10, 0.0, 9.0, 0.0, 0.0, 0, 81, true, 'pro', NULL),
    ('Vinagre de maçã', 'Castelo', 'Bebidas', 'ml', 10, 10, 0.0, 0.0, 0.4, 0.0, 1, 2, true, 'pro', NULL),
    ('Vinagre balsâmico', 'Castelo', 'Bebidas', 'ml', 10, 10, 0.0, 0.0, 1.5, 0.0, 2, 6, true, 'pro', NULL),

    -- ============================================================
    -- MOLHOS / TEMPEROS EXTRAS
    -- ============================================================
    ('Molho BBQ original', 'Heinz', 'Legumes', 'ml', 15, 15, 0.0, 0.0, 5.0, 0.0, 130, 20, true, 'pro', NULL),
    ('Mostarda Dijon', 'Heinz', 'Legumes', 'g', 12, 12, 0.6, 0.4, 0.6, 0.0, 240, 8, true, 'pro', NULL),
    ('Molho de tomate tradicional', 'Pomarola', 'Legumes', 'g', 60, 60, 0.8, 0.4, 5.0, 0.6, 280, 27, true, 'pro', NULL),
    ('Molho de tomate manjericão', 'Pomarola', 'Legumes', 'g', 60, 60, 0.8, 0.4, 5.0, 0.6, 280, 27, true, 'pro', NULL),
    ('Polpa de tomate', 'Quero', 'Legumes', 'g', 60, 60, 1.0, 0.0, 4.5, 1.0, 60, 22, true, 'pro', NULL),
    ('Sazon Verde para Carnes Brancas', 'Sazon', 'Legumes', 'g', 5, 5, 0.0, 0.0, 1.0, 0.0, 1100, 4, true, 'pro', NULL),
    ('Sazon Vermelho para Carnes Vermelhas', 'Sazon', 'Legumes', 'g', 5, 5, 0.0, 0.0, 1.0, 0.0, 1100, 4, true, 'pro', NULL),
    ('Caldo carne cubo', 'Knorr', 'Legumes', 'unidade', 1, 9.5, 1.0, 1.0, 1.0, 0.0, 1100, 17, true, 'pro', NULL),
    ('Maionese tradicional', 'Heinz', 'Gorduras', 'g', 12, 12, 0.0, 6.0, 0.5, 0.0, 100, 56, true, 'pro', NULL),

    -- ============================================================
    -- PASTAS / GORDURAS FUNCIONAIS / WHEY BARS EXTRAS
    -- ============================================================
    ('Pasta de amendoim crocante zero açúcar', 'Mandubim', 'Gorduras', 'g', 15, 15, 4.5, 7.0, 3.0, 1.5, 0, 93, true, 'pro', NULL),
    ('Pasta de amendoim com chocolate', 'Mandubim', 'Gorduras', 'g', 15, 15, 4.0, 7.5, 4.5, 1.5, 5, 102, true, 'pro', NULL),
    ('Whey Bar Best Whey crocante', 'Atlhetica Nutrition', 'Suplementos', 'unidade', 1, 32, 14.0, 4.0, 16.0, 1.5, 105, 156, true, 'pro', NULL),
    ('Whey Bar Black chocolate', 'Black Skull', 'Suplementos', 'unidade', 1, 35, 13.0, 5.0, 16.0, 1.5, 110, 161, true, 'pro', NULL),
    ('Smart Bar Whey crocante', 'Belive', 'Suplementos', 'unidade', 1, 40, 14.0, 5.5, 17.5, 3.0, 90, 175, true, 'pro', NULL),
    ('Snack proteico crocante', 'Wickbold', 'Suplementos', 'g', 30, 30, 8.0, 5.0, 16.0, 2.0, 110, 141, true, 'pro', NULL),
    ('Iogurte Yopro 25g baunilha', 'Danone', 'Laticínios', 'g', 250, 250, 25.0, 1.0, 6.0, 0.0, 175, 138, true, 'pro', NULL);

  -- ============================================================
  -- BATCH 4 PRO — busca ampla: polpas, laticínios infantis, queijos especiais,
  -- chocolates premium, doces tradicionais, sucos em pó, cafés extras,
  -- achocolatados, geleias, leite em pó, massas, peixes/carnes congelados,
  -- pré-treinos/aminos, oleaginosas, sopas, biscoitos, condimentos, hortifruti
  -- ============================================================

  INSERT INTO public.food_library
    (name, brand, category, unit, ref_qty, ref_weight_g, protein_g, fat_g, carbs_g, fiber_g, sodium_mg, calories, is_public, required_tier, doctor_id)
  VALUES
    -- POLPAS / AÇAÍ
    ('Açaí pulp tradicional', 'Sambazon', 'Frutas', 'g', 100, 100, 1.4, 6.0, 6.5, 2.5, 8, 84, true, 'pro', NULL),
    ('Polpa de açaí com guaraná', 'Frooty', 'Frutas', 'g', 100, 100, 1.4, 5.5, 8.0, 2.5, 7, 87, true, 'pro', NULL),
    ('Polpa de maracujá', 'Frooty', 'Frutas', 'g', 100, 100, 1.0, 0.4, 12.5, 1.0, 2, 58, true, 'pro', NULL),
    ('Polpa de manga', 'Frooty', 'Frutas', 'g', 100, 100, 0.5, 0.2, 14.0, 1.5, 1, 60, true, 'pro', NULL),
    ('Polpa de morango', 'Frooty', 'Frutas', 'g', 100, 100, 0.7, 0.3, 8.0, 1.5, 1, 38, true, 'pro', NULL),
    ('Polpa de abacaxi', 'Frooty', 'Frutas', 'g', 100, 100, 0.5, 0.1, 12.0, 1.0, 1, 51, true, 'pro', NULL),
    ('Polpa de caju', 'Frooty', 'Frutas', 'g', 100, 100, 1.0, 0.3, 9.5, 1.5, 4, 45, true, 'pro', NULL),
    ('Polpa de goiaba', 'Frooty', 'Frutas', 'g', 100, 100, 1.0, 0.4, 12.5, 5.5, 1, 57, true, 'pro', NULL),
    ('Polpa de acerola', 'Frooty', 'Frutas', 'g', 100, 100, 0.9, 0.2, 7.5, 1.5, 2, 36, true, 'pro', NULL),
    ('Açaí na tigela tradicional', 'Açaí Tribal', 'Frutas', 'g', 200, 200, 2.5, 11.0, 30.0, 4.0, 12, 229, true, 'pro', NULL),

    -- LATICÍNIOS INFANTIS / FERMENTADOS / EXTRAS
    ('Petit Suisse morango', 'Danoninho', 'Laticínios', 'g', 90, 90, 5.0, 2.5, 14.0, 0.0, 50, 99, true, 'pro', NULL),
    ('Petit Suisse baunilha', 'Danoninho', 'Laticínios', 'g', 90, 90, 5.0, 2.5, 14.0, 0.0, 50, 99, true, 'pro', NULL),
    ('Chambinho morango', 'Nestlé', 'Laticínios', 'g', 80, 80, 4.0, 2.5, 12.5, 0.0, 50, 89, true, 'pro', NULL),
    ('Chamyto morango', 'Nestlé', 'Laticínios', 'ml', 100, 100, 1.6, 0.6, 13.5, 0.0, 35, 65, true, 'pro', NULL),
    ('Iogurte natural integral', 'Nestlé', 'Laticínios', 'g', 170, 170, 5.5, 4.0, 8.5, 0.0, 80, 92, true, 'pro', NULL),
    ('Iogurte Molico zero gordura', 'Nestlé', 'Laticínios', 'g', 170, 170, 6.0, 0.0, 9.0, 0.0, 80, 60, true, 'pro', NULL),
    ('Yakult Tonyu soja', 'Yakult', 'Bebidas', 'ml', 80, 80, 2.0, 0.5, 12.5, 0.0, 25, 62, true, 'pro', NULL),
    ('Cheddar fatiado', 'Polenghi', 'Laticínios', 'fatia', 2, 30, 5.5, 7.5, 1.0, 0.0, 280, 93, true, 'pro', NULL),
    ('Parmesão ralado fresco', 'Polenghi', 'Laticínios', 'g', 10, 10, 4.0, 3.0, 0.5, 0.0, 90, 45, true, 'pro', NULL),
    ('Manteiga com sal', 'Tirolez', 'Gorduras', 'g', 10, 10, 0.1, 8.2, 0.1, 0.0, 70, 74, true, 'pro', NULL),
    ('Requeijão cremoso tradicional', 'Polenghi', 'Laticínios', 'g', 30, 30, 1.8, 7.5, 1.0, 0.0, 130, 79, true, 'pro', NULL),
    ('Requeijão cremoso light', 'Polenghi', 'Laticínios', 'g', 30, 30, 3.0, 5.4, 1.5, 0.0, 130, 67, true, 'pro', NULL),
    ('Requeijão cremoso tradicional', 'Itambé', 'Laticínios', 'g', 30, 30, 1.8, 7.5, 1.0, 0.0, 130, 79, true, 'pro', NULL),
    ('Manteiga sem sal', 'Camponesa', 'Gorduras', 'g', 10, 10, 0.1, 8.4, 0.1, 0.0, 1, 76, true, 'pro', NULL),

    -- QUEIJOS ESPECIAIS
    ('Queijo coalho', 'Tirolez', 'Laticínios', 'g', 30, 30, 6.0, 6.5, 0.5, 0.0, 230, 84, true, 'pro', NULL),
    ('Queijo provolone defumado', 'Tirolez', 'Laticínios', 'g', 30, 30, 7.5, 7.5, 0.5, 0.0, 240, 100, true, 'pro', NULL),
    ('Queijo gorgonzola', 'Polenghi', 'Laticínios', 'g', 30, 30, 6.0, 8.5, 0.5, 0.0, 350, 102, true, 'pro', NULL),
    ('Queijo Camembert', 'President', 'Laticínios', 'g', 30, 30, 6.0, 7.0, 0.5, 0.0, 250, 89, true, 'pro', NULL),
    ('Queijo Brie', 'President', 'Laticínios', 'g', 30, 30, 6.0, 8.0, 0.5, 0.0, 220, 98, true, 'pro', NULL),
    ('Queijo do reino', 'Polenghi', 'Laticínios', 'g', 30, 30, 7.0, 8.0, 0.5, 0.0, 200, 102, true, 'pro', NULL),
    ('Queijo gruyère importado', 'Emmi', 'Laticínios', 'g', 30, 30, 8.5, 9.0, 0.0, 0.0, 220, 115, true, 'pro', NULL),
    ('Queijo cheddar fatiado', 'Tirolez', 'Laticínios', 'fatia', 2, 30, 5.5, 7.5, 1.0, 0.0, 280, 94, true, 'pro', NULL),

    -- CHOCOLATES PREMIUM
    ('Chocolate Lindt 85% cacau', 'Lindt', 'Gorduras', 'g', 25, 25, 3.0, 12.5, 5.0, 3.5, 5, 144, true, 'pro', NULL),
    ('Língua de Gato ao leite', 'Kopenhagen', 'Gorduras', 'unidade', 1, 13, 1.0, 4.5, 7.0, 0.4, 10, 73, true, 'pro', NULL),
    ('Chocolate ao leite tradicional', 'Brasil Cacau', 'Gorduras', 'g', 25, 25, 1.5, 7.5, 14.0, 0.4, 30, 130, true, 'pro', NULL),
    ('Chocolate 70% origem Bahia', 'Dengo', 'Gorduras', 'g', 25, 25, 2.5, 11.5, 8.0, 3.0, 5, 145, true, 'pro', NULL),
    ('Chocolate 70% bean to bar', 'Chocolat du Jour', 'Gorduras', 'g', 25, 25, 2.5, 11.0, 8.5, 2.5, 5, 142, true, 'pro', NULL),
    ('Aero menta', 'Nestlé', 'Gorduras', 'g', 25, 25, 1.5, 8.0, 13.5, 0.4, 30, 132, true, 'pro', NULL),
    ('Diamante Negro zero açúcar', 'Lacta', 'Gorduras', 'g', 25, 25, 2.0, 9.0, 9.0, 4.0, 30, 125, true, 'pro', NULL),
    ('Talento avelã', 'Garoto', 'Gorduras', 'g', 25, 25, 2.0, 8.5, 13.5, 0.5, 30, 138, true, 'pro', NULL),
    ('Trufa ao leite tradicional', 'Cacau Show', 'Gorduras', 'unidade', 1, 22, 1.5, 6.5, 13.0, 0.5, 18, 117, true, 'pro', NULL),
    ('Chocolate ao leite 60% cacau', 'Cacau Show', 'Gorduras', 'g', 25, 25, 2.5, 11.0, 8.5, 2.5, 5, 143, true, 'pro', NULL),

    -- DOCES TRADICIONAIS BRASILEIROS
    ('Pé de moleque', 'Yoki', 'Gorduras', 'unidade', 1, 25, 4.5, 7.5, 12.0, 1.5, 30, 134, true, 'pro', NULL),
    ('Quindim individual', 'Sodiê Doces', 'Carboidratos', 'unidade', 1, 50, 3.5, 5.5, 18.0, 0.0, 25, 136, true, 'pro', NULL),
    ('Cocada de forno', 'Predilecta', 'Carboidratos', 'unidade', 1, 30, 1.5, 4.0, 18.0, 1.5, 15, 114, true, 'pro', NULL),
    ('Goiabada cascão', 'Predilecta', 'Carboidratos', 'g', 30, 30, 0.2, 0.0, 23.0, 1.5, 12, 92, true, 'pro', NULL),
    ('Goiabada cremosa', 'Predilecta', 'Carboidratos', 'g', 30, 30, 0.3, 0.0, 22.5, 1.0, 10, 91, true, 'pro', NULL),
    ('Bananada cremosa', 'Caseiro', 'Carboidratos', 'g', 30, 30, 0.5, 0.0, 22.0, 1.5, 8, 90, true, 'pro', NULL),
    ('Marmelada', 'Predilecta', 'Carboidratos', 'g', 30, 30, 0.2, 0.0, 22.0, 1.0, 10, 89, true, 'pro', NULL),
    ('Bala de coco', 'Florestal', 'Carboidratos', 'unidade', 4, 20, 0.4, 0.5, 17.0, 0.0, 20, 74, true, 'pro', NULL),

    -- SUCOS EM PÓ / REFRESCOS
    ('Clight laranja', 'Clight', 'Bebidas', 'g', 8, 8, 0.0, 0.0, 1.0, 0.0, 30, 4, true, 'pro', NULL),
    ('Clight uva', 'Clight', 'Bebidas', 'g', 8, 8, 0.0, 0.0, 1.0, 0.0, 30, 4, true, 'pro', NULL),
    ('Tang abacaxi', 'Tang', 'Bebidas', 'g', 25, 25, 0.0, 0.0, 22.0, 0.0, 60, 88, true, 'pro', NULL),
    ('Trink limão', 'Trink', 'Bebidas', 'g', 25, 25, 0.0, 0.0, 22.0, 0.0, 70, 88, true, 'pro', NULL),
    ('Mid uva', 'Mid', 'Bebidas', 'g', 30, 30, 0.0, 0.0, 25.0, 0.0, 80, 100, true, 'pro', NULL),
    ('Refresco em pó morango', 'Frisco', 'Bebidas', 'g', 30, 30, 0.0, 0.0, 25.0, 0.0, 90, 100, true, 'pro', NULL),

    -- CAFÉS / CHÁS EXTRAS
    ('Café torrado e moído', 'Pelé', 'Bebidas', 'g', 10, 10, 1.3, 0.0, 1.6, 0.0, 0, 12, true, 'pro', NULL),
    ('Café Santa Clara', 'Santa Clara', 'Bebidas', 'g', 10, 10, 1.3, 0.0, 1.6, 0.0, 0, 12, true, 'pro', NULL),
    ('Cápsula Ristretto', 'Nespresso', 'Bebidas', 'unidade', 1, 5, 0.5, 0.0, 1.0, 0.0, 0, 6, true, 'pro', NULL),
    ('Café Special Edition', 'Orfeu', 'Bebidas', 'g', 10, 10, 1.3, 0.0, 1.6, 0.0, 0, 12, true, 'pro', NULL),
    ('Chá preto sachê', 'Lipton', 'Bebidas', 'unidade', 1, 1, 0.0, 0.0, 0.0, 0.0, 0, 0, true, 'pro', NULL),
    ('Chá hibisco sachê', 'Leão', 'Bebidas', 'unidade', 1, 1, 0.0, 0.0, 0.0, 0.0, 0, 0, true, 'pro', NULL),
    ('Chá verde japonês sachê', 'Tetley', 'Bebidas', 'unidade', 1, 1, 0.0, 0.0, 0.0, 0.0, 0, 0, true, 'pro', NULL),

    -- ACHOCOLATADOS EM PÓ
    ('Ovomaltine flocos crocantes', 'Ovomaltine', 'Carboidratos', 'g', 20, 20, 1.6, 0.6, 15.0, 0.6, 30, 72, true, 'pro', NULL),
    ('Ovomaltine em pó', 'Ovomaltine', 'Bebidas', 'g', 20, 20, 1.4, 0.6, 16.0, 0.0, 30, 75, true, 'pro', NULL),
    ('Choco Milk em pó', 'Itambé', 'Bebidas', 'g', 20, 20, 1.6, 0.5, 15.5, 0.5, 30, 73, true, 'pro', NULL),
    ('Toddy original em pó', 'Toddy', 'Bebidas', 'g', 20, 20, 1.6, 0.5, 15.0, 0.5, 30, 71, true, 'pro', NULL),
    ('Nescau zero açúcar em pó', 'Nescau', 'Bebidas', 'g', 20, 20, 1.6, 0.6, 8.0, 1.5, 30, 44, true, 'pro', NULL),

    -- GELEIAS / MEL / AÇÚCARES
    ('Geleia uva', 'Smucker''s', 'Carboidratos', 'g', 20, 20, 0.0, 0.0, 12.5, 0.2, 5, 50, true, 'pro', NULL),
    ('Geleia morango', 'Queensberry', 'Carboidratos', 'g', 20, 20, 0.0, 0.0, 12.0, 0.4, 5, 48, true, 'pro', NULL),
    ('Geleia laranja amarga', 'Queensberry', 'Carboidratos', 'g', 20, 20, 0.0, 0.0, 12.0, 0.4, 5, 48, true, 'pro', NULL),
    ('Açúcar mascavo orgânico', 'Native', 'Carboidratos', 'g', 5, 5, 0.0, 0.0, 4.6, 0.0, 1, 18, true, 'pro', NULL),
    ('Açúcar de coco', 'Naked', 'Carboidratos', 'g', 5, 5, 0.0, 0.0, 4.5, 0.0, 1, 18, true, 'pro', NULL),
    ('Geleia diet morango', 'Linea', 'Carboidratos', 'g', 20, 20, 0.4, 0.0, 4.5, 0.4, 8, 20, true, 'pro', NULL),
    ('Geleia banana com canela', 'Hemmer', 'Carboidratos', 'g', 20, 20, 0.2, 0.0, 12.0, 0.5, 5, 49, true, 'pro', NULL),

    -- LEITE EM PÓ
    ('Leite em pó integral', 'Ninho', 'Laticínios', 'g', 26, 26, 6.5, 6.7, 10.5, 0.0, 100, 128, true, 'pro', NULL),
    ('Leite em pó desnatado', 'Molico', 'Laticínios', 'g', 26, 26, 9.0, 0.4, 13.0, 0.0, 130, 92, true, 'pro', NULL),
    ('Leite em pó integral', 'Itambé', 'Laticínios', 'g', 26, 26, 6.5, 6.7, 10.5, 0.0, 100, 128, true, 'pro', NULL),
    ('Leite em pó instantâneo', 'Nilac', 'Laticínios', 'g', 26, 26, 6.5, 6.5, 10.5, 0.0, 100, 126, true, 'pro', NULL),

    -- MASSAS
    ('Espaguete tradicional', 'Renata', 'Carboidratos', 'g', 80, 80, 10.0, 1.5, 56.0, 2.5, 5, 277, true, 'pro', NULL),
    ('Penne tradicional', 'Renata', 'Carboidratos', 'g', 80, 80, 10.0, 1.5, 56.0, 2.5, 5, 277, true, 'pro', NULL),
    ('Parafuso integral', 'Adria', 'Carboidratos', 'g', 80, 80, 10.5, 2.0, 50.0, 6.0, 5, 260, true, 'pro', NULL),
    ('Espaguete tradicional', 'Adria', 'Carboidratos', 'g', 80, 80, 10.0, 1.5, 56.0, 2.5, 5, 277, true, 'pro', NULL),
    ('Espaguete integral', 'Renata', 'Carboidratos', 'g', 80, 80, 10.5, 2.0, 50.0, 6.0, 5, 260, true, 'pro', NULL),
    ('Penne tradicional', 'Galo', 'Carboidratos', 'g', 80, 80, 10.0, 1.5, 56.0, 2.5, 5, 277, true, 'pro', NULL),
    ('Talharim ovos', 'Petybon', 'Carboidratos', 'g', 80, 80, 10.5, 2.5, 56.0, 2.5, 8, 285, true, 'pro', NULL),
    ('Massa fresca para lasanha', 'Galo', 'Carboidratos', 'g', 80, 80, 9.5, 2.0, 52.0, 2.5, 8, 264, true, 'pro', NULL),

    -- PEIXES CONGELADOS / FRESCOS
    ('Filé de tilápia', 'Costa Sul', 'Proteínas', 'g', 100, 100, 20.0, 1.5, 0.0, 0.0, 50, 94, true, 'pro', NULL),
    ('Filé de salmão', 'Costa Sul', 'Proteínas', 'g', 100, 100, 20.0, 13.0, 0.0, 0.0, 60, 197, true, 'pro', NULL),
    ('Camarão grande limpo', 'Pesqueiro', 'Proteínas', 'g', 100, 100, 22.0, 1.0, 0.0, 0.0, 280, 97, true, 'pro', NULL),
    ('Bacalhau dessalgado em postas', 'Frescatto', 'Proteínas', 'g', 100, 100, 25.5, 1.0, 0.0, 0.0, 130, 116, true, 'pro', NULL),
    ('Pescada filé', 'Camil', 'Proteínas', 'g', 100, 100, 17.0, 1.5, 0.0, 0.0, 75, 82, true, 'pro', NULL),

    -- CARNES CONGELADAS / RESFRIADAS
    ('Sassami de frango', 'Sadia', 'Proteínas', 'g', 100, 100, 23.0, 1.0, 0.0, 0.0, 60, 101, true, 'pro', NULL),
    ('Coxa de frango', 'Sadia', 'Proteínas', 'g', 100, 100, 18.0, 9.0, 0.0, 0.0, 75, 153, true, 'pro', NULL),
    ('Peito de frango sem osso', 'Sadia', 'Proteínas', 'g', 100, 100, 23.0, 1.5, 0.0, 0.0, 60, 105, true, 'pro', NULL),
    ('Lombo suíno', 'Sadia', 'Proteínas', 'g', 100, 100, 22.0, 6.0, 0.0, 0.0, 60, 142, true, 'pro', NULL),
    ('Costela suína defumada', 'Aurora', 'Proteínas', 'g', 100, 100, 18.0, 22.0, 0.0, 0.0, 480, 270, true, 'pro', NULL),
    ('Linguiça frescal pernil', 'Aurora', 'Proteínas', 'g', 100, 100, 14.0, 24.0, 0.5, 0.0, 580, 274, true, 'pro', NULL),
    ('Carne moída de acém', 'Friboi', 'Proteínas', 'g', 100, 100, 21.0, 14.0, 0.0, 0.0, 60, 210, true, 'pro', NULL),
    ('Acém bovino em cubos', 'Friboi', 'Proteínas', 'g', 100, 100, 21.0, 11.0, 0.0, 0.0, 60, 183, true, 'pro', NULL),

    -- PRÉ-TREINO / AMINOS / EAA / ALBUMINA
    ('Pré-treino Hórus 2.0', 'Max Titanium', 'Suplementos', 'g', 10, 10, 0.5, 0.0, 1.5, 0.0, 100, 8, true, 'pro', NULL),
    ('Pré-treino Insane', 'Insane Pre', 'Suplementos', 'g', 10, 10, 0.5, 0.0, 1.5, 0.0, 110, 8, true, 'pro', NULL),
    ('Pré-treino Haze', 'Arsenal Nutrition', 'Suplementos', 'g', 10, 10, 0.5, 0.0, 1.5, 0.0, 100, 8, true, 'pro', NULL),
    ('BCAA tabletes', 'Dux', 'Suplementos', 'unidade', 4, 5, 4.0, 0.0, 0.0, 0.0, 0, 16, true, 'pro', NULL),
    ('EAA Aminos', 'Probiótica', 'Suplementos', 'g', 10, 10, 8.0, 0.0, 1.0, 0.0, 0, 36, true, 'pro', NULL),
    ('Glutamina pura', 'Atlhetica Nutrition', 'Suplementos', 'g', 5, 5, 5.0, 0.0, 0.0, 0.0, 0, 20, true, 'pro', NULL),
    ('Albumina premium', 'Naturovos', 'Suplementos', 'g', 30, 30, 24.0, 0.0, 2.4, 0.0, 200, 106, true, 'pro', NULL),
    ('Pasta de amendoim com whey baunilha', 'Probiótica', 'Gorduras', 'g', 15, 15, 5.0, 6.5, 3.5, 1.0, 10, 92, true, 'pro', NULL),

    -- OLEAGINOSAS COM MARCA
    ('Castanha do Pará torrada', 'Mãe Terra', 'Gorduras', 'g', 30, 30, 4.4, 19.6, 3.5, 2.3, 5, 207, true, 'pro', NULL),
    ('Amêndoas torradas', 'Mãe Terra', 'Gorduras', 'g', 30, 30, 6.3, 14.5, 6.5, 3.7, 0, 183, true, 'pro', NULL),
    ('Nozes inglesas', 'Mãe Terra', 'Gorduras', 'g', 30, 30, 4.5, 19.5, 4.0, 2.0, 1, 210, true, 'pro', NULL),
    ('Castanha de caju torrada', 'Mãe Terra', 'Gorduras', 'g', 30, 30, 4.6, 13.6, 9.2, 1.0, 5, 175, true, 'pro', NULL),
    ('Mix de castanhas premium', 'Country', 'Gorduras', 'g', 30, 30, 6.0, 16.0, 6.0, 2.5, 90, 192, true, 'pro', NULL),
    ('Pasta de gergelim tahine', 'Yoki', 'Gorduras', 'g', 15, 15, 2.7, 8.0, 3.0, 1.5, 5, 95, true, 'pro', NULL),

    -- SOPAS / CONGELADOS / RISOTOS
    ('Sopa Vono frango com macarrão', 'Vono', 'Carboidratos', 'g', 17, 17, 1.5, 1.0, 12.0, 0.5, 700, 63, true, 'pro', NULL),
    ('Risoto cogumelos', 'Tirolez', 'Carboidratos', 'g', 200, 200, 7.0, 8.0, 38.0, 1.5, 580, 252, true, 'pro', NULL),
    ('Polenta pré-cozida', 'Yoki', 'Carboidratos', 'g', 100, 100, 2.6, 0.5, 22.0, 1.0, 5, 102, true, 'pro', NULL),
    ('Lasanha vegetariana', 'Sadia', 'Carboidratos', 'g', 350, 350, 11.0, 8.5, 38.0, 3.5, 880, 273, true, 'pro', NULL),

    -- BISCOITOS / DOCES EXTRAS
    ('Tortilhas de milho', 'Bauducco', 'Carboidratos', 'g', 30, 30, 1.5, 4.0, 21.0, 0.6, 130, 126, true, 'pro', NULL),
    ('Wafer chocolate', 'Aymoré', 'Carboidratos', 'g', 30, 30, 1.0, 7.0, 19.0, 0.4, 30, 143, true, 'pro', NULL),
    ('Maizena tradicional', 'Adria', 'Carboidratos', 'g', 30, 30, 2.0, 4.5, 22.0, 0.5, 95, 137, true, 'pro', NULL),
    ('Tortinhas chocolate', 'Bauducco', 'Carboidratos', 'unidade', 2, 30, 1.5, 6.0, 19.5, 0.4, 95, 138, true, 'pro', NULL),
    ('Belvita matinal mel', 'Belvita', 'Carboidratos', 'g', 50, 50, 4.0, 8.0, 32.0, 2.5, 200, 216, true, 'pro', NULL),
    ('Rosquinha leite', 'Mabel', 'Carboidratos', 'g', 30, 30, 1.5, 4.5, 22.5, 0.5, 95, 137, true, 'pro', NULL),

    -- CONDIMENTOS / TEMPEROS EXTRAS
    ('Açafrão da terra moído', 'Hemmer', 'Legumes', 'g', 2, 2, 0.2, 0.1, 1.2, 0.4, 1, 7, true, 'pro', NULL),
    ('Cúrcuma em pó', 'Yoki', 'Legumes', 'g', 2, 2, 0.2, 0.1, 1.4, 0.4, 1, 7, true, 'pro', NULL),
    ('Curry pó', 'Hemmer', 'Legumes', 'g', 2, 2, 0.3, 0.3, 1.1, 0.4, 1, 8, true, 'pro', NULL),
    ('Páprica doce moída', 'Yoki', 'Legumes', 'g', 2, 2, 0.3, 0.3, 1.0, 0.7, 2, 8, true, 'pro', NULL),
    ('Pimenta-do-reino moída', 'Kitano', 'Legumes', 'g', 2, 2, 0.2, 0.1, 1.2, 0.5, 1, 6, true, 'pro', NULL),
    ('Manjericão seco', 'Kitano', 'Legumes', 'g', 1, 1, 0.2, 0.1, 0.5, 0.4, 1, 3, true, 'pro', NULL),

    -- HORTIFRUTI INDUSTRIAL / CONGELADOS
    ('Cogumelo Champignon em conserva', 'La Pastina', 'Legumes', 'g', 100, 100, 3.0, 0.4, 4.5, 2.0, 320, 35, true, 'pro', NULL),
    ('Couve-flor congelada', 'Sadia', 'Legumes', 'g', 100, 100, 2.0, 0.3, 4.5, 2.0, 15, 28, true, 'pro', NULL),
    ('Brócolis congelado', 'Sadia', 'Legumes', 'g', 100, 100, 2.5, 0.4, 6.5, 2.5, 30, 36, true, 'pro', NULL),
    ('Vagem congelada', 'Sadia', 'Legumes', 'g', 100, 100, 1.8, 0.2, 7.0, 2.7, 8, 36, true, 'pro', NULL),
    ('Mandioca congelada cozida', 'Camil', 'Carboidratos', 'g', 100, 100, 1.0, 0.3, 30.1, 1.6, 0, 125, true, 'pro', NULL);

  RAISE NOTICE 'Seed PRO batches 3+4: % itens com marca inseridos.', (
    SELECT count(*) FROM public.food_library WHERE is_public = true AND required_tier = 'pro' AND brand IS NOT NULL
  );
END $$;
