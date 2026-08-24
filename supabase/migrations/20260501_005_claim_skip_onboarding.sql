-- =============================================================
-- Skip onboarding pra pacientes via claim
-- Atualiza claim_patient_invitation pra também marcar
-- tutorial_completed_at = now() quando paciente reivindica.
-- Os dados do onboarding já vieram do rascunho criado pelo doctor.
-- =============================================================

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
  SELECT pi.id, pi.patient_id, pa.profile_id, pi.consumed_at, pi.superseded_at, pi.expires_at
    INTO v_invitation_id, v_patient_id, v_profile_id, v_consumed_at, v_superseded_at, v_expires_at
  FROM public.patient_invitations pi
  JOIN public.patients pa ON pa.id = pi.patient_id
  WHERE pi.token_hash = p_token_hash
  FOR UPDATE OF pi;

  IF v_invitation_id IS NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'not_found'); END IF;
  IF v_consumed_at IS NOT NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'already_consumed'); END IF;
  IF v_superseded_at IS NOT NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'superseded'); END IF;
  IF v_expires_at <= now() THEN RETURN jsonb_build_object('ok', false, 'reason', 'expired'); END IF;

  PERFORM 1 FROM public.profiles WHERE id = v_profile_id FOR UPDATE;

  UPDATE public.profiles
    SET user_id = p_user_id,
        claim_status = 'claimed',
        tutorial_completed_at = COALESCE(tutorial_completed_at, now()),
        updated_at = now()
  WHERE id = v_profile_id;

  UPDATE public.patient_invitations SET consumed_at = now() WHERE id = v_invitation_id;

  RETURN jsonb_build_object('ok', true, 'patient_id', v_patient_id, 'profile_id', v_profile_id);
EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'user_already_linked');
END;
$$;

COMMENT ON FUNCTION public.claim_patient_invitation(text, uuid) IS
  'Atomic claim: locks invitation + profile, binds user_id, marks claimed,
   sets tutorial_completed_at (skip onboarding — dados ja vieram do rascunho).
   p_user_id MUST come from authenticated session on server (never from client).
   Returns reasons: not_found, already_consumed, superseded, expired, user_already_linked.';
