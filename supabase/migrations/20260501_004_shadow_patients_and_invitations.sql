-- =============================================================
-- Shadow patients + invitation flow
-- - Permite profile sem auth.users (rascunho criado pelo doctor)
-- - patient_invitations com token HMAC, single-use, 30d
-- =============================================================

-- Helper: resolves doctors.id for the currently authenticated user.
-- SECURITY DEFINER bypasses RLS — required because policies on `profiles` cannot
-- subquery `profiles` directly without recursion (see migrations _016/_017/_019).
CREATE OR REPLACE FUNCTION public._get_doctor_id_for_current_user()
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT d.id FROM public.doctors d
  JOIN public.profiles p ON p.id = d.profile_id
  WHERE p.user_id = (SELECT auth.uid())
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public._get_doctor_id_for_current_user() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public._get_doctor_id_for_current_user() TO authenticated, service_role;

-- 1. profiles: relaxar NOT NULL e adicionar campos de claim ----

ALTER TABLE public.profiles
  ALTER COLUMN user_id DROP NOT NULL;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS created_by_doctor_id uuid
    REFERENCES public.doctors(id) ON DELETE SET NULL;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS claim_status text NOT NULL DEFAULT 'claimed'
    CHECK (claim_status IN ('claimed', 'unclaimed'));

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS rg text;

-- Sanity: claimed sempre tem user_id; unclaimed nunca tem.
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_claim_consistency;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_claim_consistency CHECK (
    (claim_status = 'claimed'   AND user_id IS NOT NULL) OR
    (claim_status = 'unclaimed' AND user_id IS NULL)
  );

CREATE INDEX IF NOT EXISTS idx_profiles_unclaimed_by_doctor
  ON public.profiles (created_by_doctor_id, created_at DESC)
  WHERE claim_status = 'unclaimed';

-- 2. patient_invitations -----------------------------------------

CREATE TABLE IF NOT EXISTS public.patient_invitations (
  id              uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id      uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id       uuid NOT NULL REFERENCES public.doctors(id)  ON DELETE CASCADE,
  token_hash      text NOT NULL UNIQUE,
  expires_at      timestamptz NOT NULL,
  consumed_at     timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  superseded_at   timestamptz
);

CREATE INDEX IF NOT EXISTS idx_patient_invitations_patient
  ON public.patient_invitations(patient_id);

-- 1 convite ativo por paciente. Regenerar = supersede o anterior.
CREATE UNIQUE INDEX IF NOT EXISTS patient_invitations_active_per_patient
  ON public.patient_invitations(patient_id)
  WHERE consumed_at IS NULL AND superseded_at IS NULL;

-- 3. RLS ---------------------------------------------------------

ALTER TABLE public.patient_invitations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS pi_doctor_select ON public.patient_invitations;
CREATE POLICY pi_doctor_select ON public.patient_invitations
  FOR SELECT TO authenticated
  USING (doctor_id = public._get_doctor_id_for_current_user());

DROP POLICY IF EXISTS pi_doctor_insert ON public.patient_invitations;
CREATE POLICY pi_doctor_insert ON public.patient_invitations
  FOR INSERT TO authenticated
  WITH CHECK (doctor_id = public._get_doctor_id_for_current_user());

DROP POLICY IF EXISTS pi_doctor_update ON public.patient_invitations;
CREATE POLICY pi_doctor_update ON public.patient_invitations
  FOR UPDATE TO authenticated
  USING (doctor_id = public._get_doctor_id_for_current_user())
  WITH CHECK (doctor_id = public._get_doctor_id_for_current_user());

DROP POLICY IF EXISTS profiles_doctor_unclaimed_select ON public.profiles;
CREATE POLICY profiles_doctor_unclaimed_select ON public.profiles
  FOR SELECT TO authenticated
  USING (
    claim_status = 'unclaimed'
    AND created_by_doctor_id IS NOT NULL
    AND created_by_doctor_id = public._get_doctor_id_for_current_user()
  );

DROP POLICY IF EXISTS profiles_doctor_unclaimed_update ON public.profiles;
CREATE POLICY profiles_doctor_unclaimed_update ON public.profiles
  FOR UPDATE TO authenticated
  USING (
    claim_status = 'unclaimed'
    AND created_by_doctor_id IS NOT NULL
    AND created_by_doctor_id = public._get_doctor_id_for_current_user()
  )
  WITH CHECK (
    claim_status = 'unclaimed'
    AND created_by_doctor_id = public._get_doctor_id_for_current_user()
  );

-- 4. RPC: cota de drafts diários por doctor ----------------------

CREATE OR REPLACE FUNCTION public.count_doctor_drafts_today(p_doctor_id uuid)
RETURNS integer
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)::integer
  FROM public.profiles
  WHERE created_by_doctor_id = p_doctor_id
    AND created_at >= (now() - INTERVAL '24 hours');
$$;

REVOKE ALL ON FUNCTION public.count_doctor_drafts_today(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.count_doctor_drafts_today(uuid) TO service_role;

COMMENT ON FUNCTION public.count_doctor_drafts_today(uuid) IS
  'Quantos rascunhos o doctor criou nas últimas 24h. Usado pra cota DRAFT_DAILY_QUOTA.';

-- 5. RPC: claim atomic (consumes invite + binds user_id) ---------

CREATE OR REPLACE FUNCTION public.claim_patient_invitation(
  p_token_hash text,
  p_user_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_invitation_id uuid;
  v_patient_id uuid;
  v_profile_id uuid;
  v_consumed_at timestamptz;
  v_superseded_at timestamptz;
  v_expires_at timestamptz;
BEGIN
  -- Lookup without state filter — we want to differentiate failure reasons
  SELECT pi.id, pi.patient_id, pa.profile_id, pi.consumed_at, pi.superseded_at, pi.expires_at
    INTO v_invitation_id, v_patient_id, v_profile_id, v_consumed_at, v_superseded_at, v_expires_at
  FROM public.patient_invitations pi
  JOIN public.patients pa ON pa.id = pi.patient_id
  WHERE pi.token_hash = p_token_hash
  FOR UPDATE OF pi;

  IF v_invitation_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_found');
  END IF;
  IF v_consumed_at IS NOT NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'already_consumed');
  END IF;
  IF v_superseded_at IS NOT NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'superseded');
  END IF;
  IF v_expires_at <= now() THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'expired');
  END IF;

  -- Lock the profile row too (race protection)
  PERFORM 1 FROM public.profiles WHERE id = v_profile_id FOR UPDATE;

  -- Bind user_id + mark claimed
  UPDATE public.profiles
    SET user_id = p_user_id,
        claim_status = 'claimed',
        updated_at = now()
  WHERE id = v_profile_id;

  -- Burn the invitation
  UPDATE public.patient_invitations
    SET consumed_at = now()
  WHERE id = v_invitation_id;

  RETURN jsonb_build_object(
    'ok', true,
    'patient_id', v_patient_id,
    'profile_id', v_profile_id
  );
EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'user_already_linked');
END;
$$;

REVOKE ALL ON FUNCTION public.claim_patient_invitation(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_patient_invitation(text, uuid) TO service_role;

COMMENT ON FUNCTION public.claim_patient_invitation(text, uuid) IS
  'Atomic claim: locks invitation + profile, binds user_id, marks claimed.
   p_user_id MUST come from the authenticated session on the server (never from client input).
   Returns reasons: not_found, already_consumed, superseded, expired, user_already_linked.';
