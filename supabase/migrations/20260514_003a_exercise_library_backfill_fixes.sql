-- Exercise Library 3D — Fase 1 (Backfill fixes)
-- Recategoriza alguns compostos clássicos que caíram em 'isolado'
-- por causa de heurística incompleta no 20260514_003.
-- Idempotente: só atualiza onde mecânica não bate com expectativa.

-- Compostos missed pela heurística original:
-- Hip thrust, Stiff/RDL (com halteres), Kettlebell swing, Wall ball, Box jump, Sled push
UPDATE public.exercise_library
SET mechanic = 'composto'
WHERE mechanic = 'isolado' AND (
     name ILIKE '%hip thrust%'
  OR name ILIKE '%stiff%'
  OR name ILIKE '%kettlebell swing%'
  OR name ILIKE '%wall ball%'
  OR name ILIKE '%box jump%'
  OR name ILIKE '%sled push%'
);

-- Documentação inline: rodar dedup novamente é seguro mas inútil — slugs já estão únicos.
-- Se um novo seed introduzir colisões, fazer migration ad-hoc específica.
