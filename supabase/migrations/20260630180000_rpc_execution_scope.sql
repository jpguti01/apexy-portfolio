-- Remove anonymous execution from authenticated and service-only RPCs.
REVOKE EXECUTE ON FUNCTION public._get_doctor_id_for_current_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._get_doctor_id_for_current_user() TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.apex_chat_usage_increment(uuid, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.apex_chat_usage_increment(uuid, date) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.claim_patient_invitation(text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_patient_invitation(text, uuid) TO service_role;

REVOKE EXECUTE ON FUNCTION public.increment_food_log_usage(uuid, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.increment_food_log_usage(uuid, date) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.is_apex_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_apex_admin() TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.is_gym_staff(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_gym_staff(uuid, text) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.list_my_sessions() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_my_sessions() TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.match_apex_knowledge(extensions.vector, double precision, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.match_apex_knowledge(extensions.vector, double precision, integer)
  TO service_role;

REVOKE EXECUTE ON FUNCTION public.revoke_other_sessions() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revoke_other_sessions() TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.revoke_session(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revoke_session(uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.save_food_log_with_items(
  uuid, date, text, text, numeric, numeric, numeric, numeric, text, text, text, jsonb
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_food_log_with_items(
  uuid, date, text, text, numeric, numeric, numeric, numeric, text, text, text, jsonb
) TO authenticated, service_role;
