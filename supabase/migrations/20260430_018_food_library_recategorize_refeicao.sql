-- food_library: recategoriza pratos prontos pra nova categoria 'Refeição'.
-- Pizzas, lasanhas, marmitas, bowls, strogonoff, parmegiana, escondidinho, risoto, etc.
-- antes estavam em 'Carboidratos' ou 'Proteínas' — classificação simplista pra prato pronto.

UPDATE public.food_library
   SET category = 'Refeição'
 WHERE is_public = true
   AND (
     name ILIKE 'Pizza%'
     OR name ILIKE 'Lasanha%'
     OR name ILIKE 'Marmita%'
     OR name ILIKE 'Bowl%'
     OR name ILIKE 'Strogonoff%'
     OR name ILIKE 'Escondidinho%'
     OR name ILIKE 'Risoto%'
     OR name ILIKE '%parmegiana%'
     OR name ILIKE 'Picadinho%'
     OR name ILIKE 'Frango xadrez%'
   );
