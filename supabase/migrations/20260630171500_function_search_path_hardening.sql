-- Pin object resolution for every remaining application-owned public function.
-- pg_temp stays last so temporary objects can never shadow application objects.
ALTER FUNCTION public.apex_patient_memory_set_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.build_food_verification_links(text, text, text) SET search_path = public, pg_temp;
ALTER FUNCTION public.compute_level_from_xp(bigint) SET search_path = public, pg_temp;
ALTER FUNCTION public.email_preferences_touch_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.enforce_doctor_tags_cap() SET search_path = public, pg_temp;
ALTER FUNCTION public.get_my_patient_id() SET search_path = public, pg_temp;
ALTER FUNCTION public.patient_memory_touch_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.profiles_cpf_normalize_and_validate() SET search_path = public, pg_temp;
ALTER FUNCTION public.protect_review_patient_fields() SET search_path = public, pg_temp;
ALTER FUNCTION public.set_doctor_agents_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.set_doctor_rewards_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.set_updated_at_marketplace() SET search_path = public, pg_temp;
ALTER FUNCTION public.set_updated_at_patient_milestones() SET search_path = public, pg_temp;
ALTER FUNCTION public.set_updated_at_timestamp() SET search_path = public, pg_temp;
ALTER FUNCTION public.set_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.specialty_allows_plan_type(text, text) SET search_path = public, pg_temp;
ALTER FUNCTION public.tg_doctor_leads_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.tg_newsletter_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.tg_touch_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.touch_review_reply_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.touch_tutorials_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.validate_cpf(text) SET search_path = public, pg_temp;
