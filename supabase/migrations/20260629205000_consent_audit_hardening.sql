-- Consent records are append-only evidence. Browser clients may read their
-- own rows, while creation and revocation go through authenticated API routes.

DROP POLICY IF EXISTS "consent_records_insert_own" ON public.consent_records;
DROP POLICY IF EXISTS "consent_records_revoke_own" ON public.consent_records;

REVOKE INSERT, UPDATE, DELETE ON public.consent_records FROM anon, authenticated;
GRANT SELECT ON public.consent_records TO authenticated;

CREATE UNIQUE INDEX IF NOT EXISTS consent_records_one_active_version_idx
  ON public.consent_records (user_id, document_type, document_version)
  WHERE revoked_at IS NULL;

COMMENT ON TABLE public.consent_records IS
  'Append-only LGPD consent evidence. Writes and revocations are server-side only; users retain read access to their own records.';
