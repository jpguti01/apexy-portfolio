-- ============================================================
-- Apex multi-domain agent foundation
-- ============================================================
-- Renomeia clinico_audit -> apex_audit, clinico_chat_usage -> apex_chat_usage
-- Adiciona colunas pra suportar multi-domain (scope, role, profile_id, entity_ref)
-- chat_histories ganha entity_ref polimorfico
-- ============================================================

-- 1. Rename clinico_audit -> apex_audit + add scope/role/entity_ref
ALTER TABLE IF EXISTS public.clinico_audit RENAME TO apex_audit;

ALTER TABLE public.apex_audit
  ADD COLUMN IF NOT EXISTS scope TEXT NOT NULL DEFAULT 'clinical'
    CHECK (scope IN ('clinical','crm','financial','autofill','general')),
  ADD COLUMN IF NOT EXISTS role TEXT
    CHECK (role IN ('doctor','admin')),
  ADD COLUMN IF NOT EXISTS profile_id UUID
    REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS entity_type TEXT
    CHECK (entity_type IN ('patient','lead','payment')),
  ADD COLUMN IF NOT EXISTS entity_id UUID;

-- doctor_id antigo era NOT NULL — afrouxa pra novo codigo gravar via profile_id
ALTER TABLE public.apex_audit ALTER COLUMN doctor_id DROP NOT NULL;

-- Backfill role + profile_id de linhas existentes
UPDATE public.apex_audit a
SET role = 'doctor',
    profile_id = d.profile_id,
    entity_type = CASE WHEN a.patient_id IS NOT NULL THEN 'patient' ELSE NULL END,
    entity_id = a.patient_id
FROM public.doctors d
WHERE a.doctor_id = d.id AND a.role IS NULL;

CREATE INDEX IF NOT EXISTS idx_apex_audit_profile_scope
  ON public.apex_audit(profile_id, scope, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_apex_audit_entity
  ON public.apex_audit(entity_type, entity_id) WHERE entity_id IS NOT NULL;

-- Substitui policy antiga (nome real: clinico_audit_select) por policies separadas
DROP POLICY IF EXISTS "clinico_audit_select" ON public.apex_audit;
DROP POLICY IF EXISTS "clinico_audit_doctor_select" ON public.apex_audit;
DROP POLICY IF EXISTS "clinico_audit_admin_select" ON public.apex_audit;
DROP POLICY IF EXISTS "apex_audit_doctor_select" ON public.apex_audit;
DROP POLICY IF EXISTS "apex_audit_admin_select" ON public.apex_audit;

CREATE POLICY "apex_audit_doctor_select"
  ON public.apex_audit FOR SELECT TO authenticated
  USING (profile_id IN (
    SELECT id FROM public.profiles WHERE user_id = auth.uid()
  ));

CREATE POLICY "apex_audit_admin_select"
  ON public.apex_audit FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

-- 2. Rename clinico_chat_usage -> apex_chat_usage + atualiza policies
ALTER TABLE IF EXISTS public.clinico_chat_usage RENAME TO apex_chat_usage;

DROP POLICY IF EXISTS "doctor reads own usage" ON public.apex_chat_usage;
DROP POLICY IF EXISTS "admin reads all clinico usage" ON public.apex_chat_usage;
DROP POLICY IF EXISTS "doctor reads own apex usage" ON public.apex_chat_usage;
DROP POLICY IF EXISTS "admin reads all apex usage" ON public.apex_chat_usage;

CREATE POLICY "doctor reads own apex usage" ON public.apex_chat_usage
  FOR SELECT TO authenticated
  USING (doctor_id IN (
    SELECT d.id FROM public.doctors d
    JOIN public.profiles p ON p.id = d.profile_id
    WHERE p.user_id = auth.uid()
  ));

CREATE POLICY "admin reads all apex usage" ON public.apex_chat_usage
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

-- 3. Renomeia constraints legacy (Postgres nao auto-renomeia constraints com ALTER TABLE RENAME)
ALTER TABLE public.apex_audit RENAME CONSTRAINT clinico_audit_pkey TO apex_audit_pkey;
ALTER TABLE public.apex_audit RENAME CONSTRAINT clinico_audit_doctor_id_fkey TO apex_audit_doctor_id_fkey;
ALTER TABLE public.apex_audit RENAME CONSTRAINT clinico_audit_patient_id_fkey TO apex_audit_patient_id_fkey;
ALTER TABLE public.apex_chat_usage RENAME CONSTRAINT clinico_chat_usage_pkey TO apex_chat_usage_pkey;
ALTER TABLE public.apex_chat_usage RENAME CONSTRAINT clinico_chat_usage_doctor_id_fkey TO apex_chat_usage_doctor_id_fkey;

-- 4. chat_histories ganha entity_ref polimorfico
ALTER TABLE public.chat_histories
  ADD COLUMN IF NOT EXISTS entity_type TEXT
    CHECK (entity_type IN ('patient','lead','payment')),
  ADD COLUMN IF NOT EXISTS entity_id UUID;

UPDATE public.chat_histories
SET entity_type = 'patient', entity_id = patient_id
WHERE patient_id IS NOT NULL AND entity_type IS NULL;

CREATE INDEX IF NOT EXISTS idx_chat_histories_entity
  ON public.chat_histories(entity_type, entity_id) WHERE entity_id IS NOT NULL;
