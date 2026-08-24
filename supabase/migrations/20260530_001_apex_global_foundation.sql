-- Apex Global · Onda 0 — fundação country-aware.
-- Idempotente: usa IF NOT EXISTS / DROP CONSTRAINT IF EXISTS.

-- 1. profiles: país, timezone, sistema de unidades, id nacional genérico
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS country text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS timezone text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS measurement_system text NOT NULL DEFAULT 'metric';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS national_id text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS national_id_type text;

ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_measurement_system_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_measurement_system_check
  CHECK (measurement_system IN ('metric','imperial'));

-- 2. Estender CHECK de locale (hoje só pt-BR/en → 5 locales)
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_locale_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_locale_check
  CHECK (locale IN ('pt-BR','en','es','fr','zh-CN'));

-- 3. Backfill: usuários existentes são brasileiros + CPF vira national_id genérico
UPDATE profiles SET country = 'BR' WHERE country IS NULL;
UPDATE profiles
  SET national_id = cpf, national_id_type = 'CPF'
  WHERE cpf IS NOT NULL AND cpf <> '' AND national_id IS NULL;

COMMENT ON COLUMN profiles.country IS 'ISO-3166 alpha-2 — país do usuário (geo-IP/escolha). Apex Global Onda 0.';
COMMENT ON COLUMN profiles.measurement_system IS 'metric|imperial — separado do idioma. Banco guarda métrico canônico.';
COMMENT ON COLUMN profiles.national_id IS 'ID nacional genérico (CPF no BR, CURP/DNI/SSN em outros). Generaliza profiles.cpf.';

-- 4. Tabela polimórfica de credencial profissional
CREATE TABLE IF NOT EXISTS professional_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  country text NOT NULL,
  credential_type text NOT NULL,
  credential_number text NOT NULL,
  issuing_body text,
  verification_status text NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('pending','verified','rejected','expired')),
  document_url text,
  scope_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  verified_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_prof_cred_doctor ON professional_credentials(doctor_id);

ALTER TABLE professional_credentials ENABLE ROW LEVEL SECURITY;

-- RLS: o próprio doctor lê/escreve as suas credenciais; admin lê/escreve todas.
DROP POLICY IF EXISTS prof_cred_owner_select ON professional_credentials;
CREATE POLICY prof_cred_owner_select ON professional_credentials FOR SELECT
  USING (
    doctor_id IN (
      SELECT d.id FROM doctors d
      JOIN profiles p ON p.id = d.profile_id
      WHERE p.user_id = auth.uid()
    )
    OR EXISTS (SELECT 1 FROM profiles p WHERE p.user_id = auth.uid() AND p.role = 'admin')
  );

DROP POLICY IF EXISTS prof_cred_owner_write ON professional_credentials;
CREATE POLICY prof_cred_owner_write ON professional_credentials FOR ALL
  USING (
    doctor_id IN (
      SELECT d.id FROM doctors d
      JOIN profiles p ON p.id = d.profile_id
      WHERE p.user_id = auth.uid()
    )
    OR EXISTS (SELECT 1 FROM profiles p WHERE p.user_id = auth.uid() AND p.role = 'admin')
  )
  WITH CHECK (
    doctor_id IN (
      SELECT d.id FROM doctors d
      JOIN profiles p ON p.id = d.profile_id
      WHERE p.user_id = auth.uid()
    )
    OR EXISTS (SELECT 1 FROM profiles p WHERE p.user_id = auth.uid() AND p.role = 'admin')
  );

-- 5. Backfill: cada doctors.crn vira uma credencial BR já verificada
INSERT INTO professional_credentials (doctor_id, country, credential_type, credential_number, verification_status, verified_at)
SELECT d.id, 'BR',
  CASE d.specialty
    WHEN 'medico' THEN 'BR_CRM'
    WHEN 'personal_trainer' THEN 'BR_CREF'
    WHEN 'psicologo' THEN 'BR_CRP'
    WHEN 'fisioterapeuta' THEN 'BR_CREFITO'
    ELSE 'BR_CRN'
  END,
  d.crn, 'verified', now()
FROM doctors d
WHERE d.crn IS NOT NULL AND d.crn <> ''
  AND NOT EXISTS (
    SELECT 1 FROM professional_credentials pc WHERE pc.doctor_id = d.id
  );
