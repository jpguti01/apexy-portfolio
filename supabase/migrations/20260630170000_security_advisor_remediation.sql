-- Reduce the externally callable surface without changing server-side workflows.

-- Aggregate views must respect the caller's permissions instead of inheriting
-- the view owner's access to the underlying interaction tables.
ALTER VIEW public.content_interaction_counts SET (security_invoker = true);
ALTER VIEW public.content_utility_counts SET (security_invoker = true);

-- Public buckets are downloadable through their public object URLs. A broad
-- SELECT policy on storage.objects additionally exposes directory listing and
-- object metadata, which the application does not use.
DROP POLICY IF EXISTS "Avatar public read" ON storage.objects;
DROP POLICY IF EXISTS "blog_images_public_read" ON storage.objects;
DROP POLICY IF EXISTS "catalog_public_read" ON storage.objects;
DROP POLICY IF EXISTS "doctor_photos_public_read" ON storage.objects;
DROP POLICY IF EXISTS "exercise_assets_public_read" ON storage.objects;
DROP POLICY IF EXISTS "lesson_videos_select_public" ON storage.objects;
DROP POLICY IF EXISTS "portfolio_images_public_read" ON storage.objects;
DROP POLICY IF EXISTS "recipe_photos_public_read" ON storage.objects;
DROP POLICY IF EXISTS "review_images_public_read" ON storage.objects;
DROP POLICY IF EXISTS "tutorial_thumbnails_public_read" ON storage.objects;

-- These events are accepted and validated by API routes using service_role.
-- Direct browser inserts allowed forged analytics and unbounded event spam.
DROP POLICY IF EXISTS "doctor_profile_views_insert" ON public.doctor_profile_views;
REVOKE INSERT ON public.doctor_profile_views FROM anon, authenticated;

DROP POLICY IF EXISTS "mpv_insert_anon" ON public.marketplace_post_views;
REVOKE INSERT ON public.marketplace_post_views FROM anon, authenticated;

DROP POLICY IF EXISTS "share_events_insert" ON public.marketplace_share_events;
REVOKE INSERT ON public.marketplace_share_events FROM anon, authenticated;

DROP POLICY IF EXISTS "briefs_insert_anyone" ON public.matchmaking_briefs;
REVOKE INSERT ON public.matchmaking_briefs FROM anon, authenticated;

-- Patients may update only events that remain attached to their own patient
-- record. The former WITH CHECK (true) allowed reassignment after an update.
DROP POLICY IF EXISTS "apex_events_patient_update" ON public.apex_proactive_events;
CREATE POLICY "apex_events_patient_update"
  ON public.apex_proactive_events
  FOR UPDATE
  TO authenticated
  USING (
    patient_id IN (
      SELECT p.id
      FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  )
  WITH CHECK (
    patient_id IN (
      SELECT p.id
      FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

-- The percentile snapshot is consumed and refreshed only by server-side code.
REVOKE SELECT ON public.doctor_specialty_percentile FROM anon, authenticated;

-- PostgreSQL grants function execution to PUBLIC by default. These functions
-- are trigger-only or called through trusted server routes, so keep only the
-- service role where a direct RPC call is required.
REVOKE EXECUTE ON FUNCTION public._sync_role_to_auth_users() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_workout_completion_trophies() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.increment_coupon_usage() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_on_comment() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_on_follow() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_on_like() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.evaluate_volume_trophies(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.evaluate_volume_trophies(uuid) TO service_role;

REVOKE EXECUTE ON FUNCTION public.count_doctor_drafts_today(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.count_doctor_drafts_today(uuid) TO service_role;

REVOKE EXECUTE ON FUNCTION public.food_audit_pending_count() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.food_audit_pending_count() TO service_role;

REVOKE EXECUTE ON FUNCTION public.record_signup_attempt(text, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_signup_attempt(text, text, integer) TO service_role;

REVOKE EXECUTE ON FUNCTION public.refresh_doctor_specialty_percentile() FROM PUBLIC, anon, authenticated;
ALTER FUNCTION public.refresh_doctor_specialty_percentile() SET search_path = public, pg_temp;
GRANT EXECUTE ON FUNCTION public.refresh_doctor_specialty_percentile() TO service_role;

REVOKE EXECUTE ON FUNCTION public.taco_reference_search(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.taco_reference_search(text, integer) TO service_role;
