-- Professional verification must be an auditable admin decision. A credential
-- number supplied by its owner is never evidence of active registration.
ALTER TABLE public.professional_credentials
  ADD COLUMN IF NOT EXISTS submitted_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS verification_notes text,
  ADD COLUMN IF NOT EXISTS verified_by_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS professional_credentials_identity_idx
  ON public.professional_credentials (doctor_id, country, credential_type);

-- Legacy rows were auto-verified without an auditor. Return them to the queue.
UPDATE public.professional_credentials
SET verification_status = 'pending', verified_at = NULL, verification_notes = NULL
WHERE verification_status = 'verified' AND verified_by_profile_id IS NULL;

DROP POLICY IF EXISTS prof_cred_owner_write ON public.professional_credentials;
DROP POLICY IF EXISTS prof_cred_owner_insert_pending ON public.professional_credentials;
DROP POLICY IF EXISTS prof_cred_owner_update_pending ON public.professional_credentials;
DROP POLICY IF EXISTS prof_cred_admin_write ON public.professional_credentials;

CREATE POLICY prof_cred_owner_insert_pending ON public.professional_credentials
  FOR INSERT TO authenticated
  WITH CHECK (
    doctor_id = public.get_my_doctor_id()
    AND verification_status = 'pending'
    AND verified_at IS NULL
    AND verified_by_profile_id IS NULL
  );

CREATE POLICY prof_cred_owner_update_pending ON public.professional_credentials
  FOR UPDATE TO authenticated
  USING (doctor_id = public.get_my_doctor_id())
  WITH CHECK (
    doctor_id = public.get_my_doctor_id()
    AND verification_status = 'pending'
    AND verified_at IS NULL
    AND verified_by_profile_id IS NULL
  );

CREATE POLICY prof_cred_admin_write ON public.professional_credentials
  FOR ALL TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

CREATE TABLE IF NOT EXISTS public.professional_credential_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  credential_id uuid NOT NULL REFERENCES public.professional_credentials(id) ON DELETE CASCADE,
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  from_status text,
  to_status text NOT NULL CHECK (to_status IN ('pending','verified','rejected','expired')),
  notes text,
  actor_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.professional_credential_events ENABLE ROW LEVEL SECURITY;
REVOKE INSERT, UPDATE, DELETE ON public.professional_credential_events FROM anon, authenticated;
GRANT SELECT ON public.professional_credential_events TO authenticated;

CREATE POLICY professional_credential_events_read ON public.professional_credential_events
  FOR SELECT TO authenticated
  USING (doctor_id = public.get_my_doctor_id() OR public.get_my_role() = 'admin');

CREATE OR REPLACE FUNCTION public.is_professional_verified(target_doctor_id uuid)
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
      AND pc.verification_status = 'verified'
      AND (pc.expires_at IS NULL OR pc.expires_at > now())
  );
$$;

REVOKE ALL ON FUNCTION public.is_professional_verified(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_professional_verified(uuid) TO anon, authenticated, service_role;

DROP VIEW IF EXISTS public.doctors_marketplace;
CREATE VIEW public.doctors_marketplace
WITH (security_invoker = true) AS
SELECT
  d.id, d.specialty, d.crn, d.public_slug, d.public_city, d.public_consultation_mode,
  p.name AS profile_name, p.avatar_url AS profile_avatar_url,
  ds.bio AS settings_bio,
  ds.formation AS settings_formation,
  ds.photo_url AS settings_photo_url,
  ds.cover_image_url AS settings_cover_image_url,
  ds.years_experience AS settings_years_experience,
  ds.tagline AS settings_tagline,
  ds.instagram_handle AS settings_instagram_handle,
  ds.price_primeira_consulta AS settings_price_primeira_consulta,
  ds.price_retorno AS settings_price_retorno,
  ds.price_reagendamento AS settings_price_reagendamento,
  COALESCE(
    (SELECT jsonb_agg(jsonb_build_object('slug', st.slug, 'label', st.label, 'emoji', st.emoji) ORDER BY st.sort_order)
     FROM public.doctor_tags dt
     JOIN public.specialty_tags st ON st.id = dt.tag_id
     WHERE dt.doctor_id = d.id),
    '[]'::jsonb
  ) AS tags,
  d.trust_tier,
  CASE d.trust_tier WHEN 'gold' THEN 3 WHEN 'silver' THEN 2 WHEN 'bronze' THEN 1 ELSE 0 END AS tier_priority
FROM public.doctors d
JOIN public.profiles p ON p.id = d.profile_id
LEFT JOIN public.doctor_settings ds ON ds.doctor_id = d.id
WHERE d.is_listed_in_marketplace = true
  AND d.public_slug IS NOT NULL
  AND p.deleted_at IS NULL
  AND public.is_professional_verified(d.id);

GRANT SELECT ON public.doctors_marketplace TO anon, authenticated;

-- Visibility is re-enabled by the admin verification route after approval.
UPDATE public.doctors d
SET is_listed_in_marketplace = false
WHERE d.is_listed_in_marketplace = true
  AND NOT public.is_professional_verified(d.id);
