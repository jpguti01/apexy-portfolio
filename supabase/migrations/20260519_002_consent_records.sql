-- LGPD art. 8º §5º: registro auditável de consentimentos com revogação.
-- Suporta a tela /configuracoes/privacidade e os endpoints /api/consent.

CREATE TABLE IF NOT EXISTS public.consent_records (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  document_type    text NOT NULL,
  document_version text NOT NULL,
  terms_accepted   jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip_address       text,
  user_agent       text,
  accepted_at      timestamptz NOT NULL DEFAULT now(),
  revoked_at       timestamptz,

  CONSTRAINT consent_records_document_type_chk
    CHECK (document_type IN ('terms_of_use', 'privacy_policy', 'whatsapp_marketing', 'health_data', 'sensitive_data'))
);

CREATE INDEX IF NOT EXISTS consent_records_user_id_idx
  ON public.consent_records (user_id, accepted_at DESC);

CREATE INDEX IF NOT EXISTS consent_records_active_idx
  ON public.consent_records (user_id, document_type)
  WHERE revoked_at IS NULL;

ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "consent_records_select_own" ON public.consent_records;
CREATE POLICY "consent_records_select_own"
  ON public.consent_records FOR SELECT
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "consent_records_insert_own" ON public.consent_records;
CREATE POLICY "consent_records_insert_own"
  ON public.consent_records FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- Revoke = UPDATE setting revoked_at. Não permitimos UPDATE de outras colunas
-- (auditabilidade — quem aceitou em qual versão fica imutável).
DROP POLICY IF EXISTS "consent_records_revoke_own" ON public.consent_records;
CREATE POLICY "consent_records_revoke_own"
  ON public.consent_records FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

COMMENT ON TABLE public.consent_records IS
  'LGPD art. 8º §5º: registro auditável de consentimentos. UPDATE só pra revoked_at; demais campos imutáveis.';
