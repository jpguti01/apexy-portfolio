-- ============================================================
-- Marketplace Sprint 7 — PDF generation pra plan_draft approvals
-- Bucket privado + RLS + coluna pdf_path em agent_approvals
-- ============================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('agent-plan-drafts', 'agent-plan-drafts', false, 10485760, ARRAY['application/pdf'])
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "agent_plan_drafts_authenticated_read" ON storage.objects;
CREATE POLICY "agent_plan_drafts_authenticated_read"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'agent-plan-drafts');

DROP POLICY IF EXISTS "agent_plan_drafts_admin_write" ON storage.objects;
CREATE POLICY "agent_plan_drafts_admin_write"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'agent-plan-drafts'
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid()
      AND role IN ('admin','doctor')
    )
  );

DROP POLICY IF EXISTS "agent_plan_drafts_admin_delete" ON storage.objects;
CREATE POLICY "agent_plan_drafts_admin_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'agent-plan-drafts'
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid()
      AND role IN ('admin','doctor')
    )
  );

ALTER TABLE public.agent_approvals
  ADD COLUMN IF NOT EXISTS pdf_path TEXT;

COMMENT ON COLUMN public.agent_approvals.pdf_path IS
  'Path no bucket agent-plan-drafts (ex: <approval_id>.pdf). NULL até ser gerado.';
