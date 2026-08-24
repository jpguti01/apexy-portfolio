-- ============================================================
-- Marketplace Sprint 7 — Real-time notifications pra approvals
-- Adiciona agent_approvals na publication supabase_realtime
-- pra que postgres_changes events sejam emitidos pro frontend.
-- ============================================================

-- Idempotente: ALTER PUBLICATION ADD TABLE falha se já tiver,
-- então usamos DO block defensivo.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
    AND tablename = 'agent_approvals'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.agent_approvals;
  END IF;
END $$;
