-- ============================================================
-- Security fix: scoped SELECT policy pro bucket agent-plan-drafts
-- Policy anterior permitia QUALQUER authenticated user fazer SELECT
-- em qualquer PDF (IDOR possivel mesmo com paths UUID-based).
--
-- Esta substitui pela versão scoped via agent_approvals join:
--   - doctor prescritor
--   - OR paciente alvo
--   - OR admin
--
-- Signed URLs criados server-side via createSignedUrl bypassam RLS
-- (por design no Supabase Storage), então uploads + delivery via
-- Evolution não quebram.
-- ============================================================

DROP POLICY IF EXISTS "agent_plan_drafts_authenticated_read" ON storage.objects;

DROP POLICY IF EXISTS "agent_plan_drafts_scoped_read" ON storage.objects;
CREATE POLICY "agent_plan_drafts_scoped_read"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'agent-plan-drafts'
    AND EXISTS (
      SELECT 1
      FROM public.agent_approvals a
      LEFT JOIN public.doctors d ON d.id = a.doctor_id
      LEFT JOIN public.patients p ON p.id = a.patient_id
      WHERE storage.objects.name = a.id::text || '.pdf'
      AND (
        d.profile_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
        OR p.profile_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
        OR EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin')
      )
    )
  );

COMMENT ON POLICY "agent_plan_drafts_scoped_read" ON storage.objects IS
  'IDOR fix: scope SELECT pra doctor prescritor OR paciente alvo OR admin. Path da forma <approval_id>.pdf é resolvido via JOIN com agent_approvals.';
