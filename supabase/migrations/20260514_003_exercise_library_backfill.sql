-- Exercise Library 3D — Fase 1 (Backfill)
-- Preenche slug, primary_muscles, mechanic, difficulty pros 91 itens originais.
-- Idempotente: só atualiza onde NULL.

-- Slug: nome sem acento, lowercase, separado por hífen
UPDATE public.exercise_library
SET slug = lower(regexp_replace(
              regexp_replace(unaccent(name), '[^a-zA-Z0-9]+', '-', 'g'),
              '(^-|-$)', '', 'g'))
WHERE slug IS NULL;

-- Edge case: slugs duplicados (improvável mas possível com unaccent)
-- Resolve adicionando sufixo numérico
WITH dups AS (
  SELECT id, slug,
         ROW_NUMBER() OVER (PARTITION BY slug ORDER BY created_at) AS rn
  FROM public.exercise_library
  WHERE slug IS NOT NULL
)
UPDATE public.exercise_library el
SET slug = dups.slug || '-' || (dups.rn - 1)::text
FROM dups
WHERE el.id = dups.id AND dups.rn > 1;

-- primary_muscles: deriva de muscle_group (default razoável)
UPDATE public.exercise_library
SET primary_muscles = ARRAY[muscle_group]
WHERE (primary_muscles = '{}' OR primary_muscles IS NULL)
  AND muscle_group IS NOT NULL;

-- mechanic: heurística por nome (compostos clássicos)
UPDATE public.exercise_library
SET mechanic = 'composto'
WHERE mechanic IS NULL AND (
     name ILIKE '%agachamento%'
  OR name ILIKE '%terra%'
  OR name ILIKE '%supino%'
  OR name ILIKE '%desenvolvimento%'
  OR name ILIKE '%remada%'
  OR name ILIKE '%barra fixa%'
  OR name ILIKE '%mergulho%'
  OR name ILIKE '%afundo%'
  OR name ILIKE '%hack squat%'
  OR name ILIKE '%leg press%'
);

UPDATE public.exercise_library
SET mechanic = 'isolado'
WHERE mechanic IS NULL;

-- difficulty: default intermediário pros existentes (revisar manualmente depois)
UPDATE public.exercise_library
SET difficulty = 'intermediario'
WHERE difficulty IS NULL;

-- unilateral: heurística por palavra
UPDATE public.exercise_library
SET unilateral = true
WHERE unilateral = false AND (
     name ILIKE '%unilateral%'
  OR name ILIKE '%alternad%'
  OR name ILIKE '%cada lado%'
  OR name ILIKE '%búlgaro%'
  OR name ILIKE '%step-up%'
);
