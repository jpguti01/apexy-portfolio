-- No-op de paridade: este arquivo existe pra alinhar a migration history
-- do repositório com a do live DB.
--
-- Contexto: durante a aplicação de 20260508_001_settings_revamp, a função
-- list_my_sessions() inicialmente teve uma referência ambígua à coluna `id`
-- (a tabela retornada e a tabela auth.sessions ambas têm `id`). Foi aplicada
-- uma migration de fix in-place (este arquivo) e o 001 foi corrigido em
-- seguida, então quando 001 roda do zero ele já vem correto.
--
-- Mantemos este 002 como arquivo vazio (no-op) pra que `supabase db push`
-- e qualquer ambiente fresh-seed tenham a mesma sequência da prod.

SELECT 1; -- no-op
