-- Professional credentials are immutable after first submission.
-- Owners can submit one pending credential; corrections are admin-reviewed events.

CREATE OR REPLACE FUNCTION public.has_professional_credential(target_doctor_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.professional_credentials pc
    WHERE pc.doctor_id = target_doctor_id
  );
$$;

REVOKE ALL ON FUNCTION public.has_professional_credential(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_professional_credential(uuid) TO authenticated, service_role;

INSERT INTO public.professional_credentials (
  doctor_id,
  country,
  credential_type,
  credential_number,
  issuing_body,
  verification_status,
  verified_at
)
SELECT
  d.id,
  COALESCE(NULLIF(UPPER(p.country), ''), 'BR') AS country,
  COALESCE(NULLIF(UPPER(p.country), ''), 'BR') || '_' ||
    CASE d.specialty
      WHEN 'medico' THEN 'CRM'
      WHEN 'personal_trainer' THEN 'CREF'
      WHEN 'psicologo' THEN 'CRP'
      WHEN 'fisioterapeuta' THEN 'CREFITO'
      ELSE 'CRN'
    END AS credential_type,
  d.crn,
  CASE d.specialty
    WHEN 'medico' THEN 'CRM'
    WHEN 'personal_trainer' THEN 'CREF'
    WHEN 'psicologo' THEN 'CRP'
    WHEN 'fisioterapeuta' THEN 'CREFITO'
    ELSE 'CRN'
  END AS issuing_body,
  'pending',
  NULL
FROM public.doctors d
JOIN public.profiles p ON p.id = d.profile_id
WHERE NULLIF(BTRIM(COALESCE(d.crn, '')), '') IS NOT NULL
  AND NOT public.has_professional_credential(d.id);

DROP POLICY IF EXISTS prof_cred_owner_write ON public.professional_credentials;
DROP POLICY IF EXISTS prof_cred_owner_update_pending ON public.professional_credentials;
DROP POLICY IF EXISTS prof_cred_owner_insert_pending ON public.professional_credentials;

CREATE POLICY prof_cred_owner_insert_pending ON public.professional_credentials
  FOR INSERT TO authenticated
  WITH CHECK (
    doctor_id = public.get_my_doctor_id()
    AND NOT public.has_professional_credential(public.get_my_doctor_id())
    AND verification_status = 'pending'
    AND verified_at IS NULL
    AND verified_by_profile_id IS NULL
  );

CREATE OR REPLACE FUNCTION public.prevent_locked_doctor_credential_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  actor_role text;
BEGIN
  IF NEW.crn IS NOT DISTINCT FROM OLD.crn
    AND NEW.specialty IS NOT DISTINCT FROM OLD.specialty THEN
    RETURN NEW;
  END IF;

  IF auth.role() = 'service_role' THEN
    RETURN NEW;
  END IF;

  SELECT p.role
  INTO actor_role
  FROM public.profiles p
  WHERE p.user_id = auth.uid()
  LIMIT 1;

  IF actor_role = 'admin' THEN
    RETURN NEW;
  END IF;

  IF public.has_professional_credential(OLD.id)
    OR NULLIF(BTRIM(COALESCE(OLD.crn, '')), '') IS NOT NULL THEN
    RAISE EXCEPTION 'professional_credential_locked' USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS doctors_prevent_locked_credential_update ON public.doctors;
CREATE TRIGGER doctors_prevent_locked_credential_update
  BEFORE UPDATE OF crn, specialty ON public.doctors
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_locked_doctor_credential_update();
