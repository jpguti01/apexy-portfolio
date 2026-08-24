-- ============================================================
-- Bug fix descoberto durante implementação do ApprovalsBell:
-- patient_invitations não estava na publication supabase_realtime,
-- então ClaimNotificationListener (commit 2026-05-16) nunca recebia
-- eventos UPDATE quando paciente reivindicava convite.
-- ============================================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
    AND tablename = 'patient_invitations'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.patient_invitations;
  END IF;
END $$;
