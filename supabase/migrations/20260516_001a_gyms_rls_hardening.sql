-- supabase/migrations/20260516_001a_gyms_rls_hardening.sql
-- Hardening follow-up to 20260516_001. Adds WITH CHECK to UPDATE policies
-- (closes cross-tenant row-move escalation) + tightens EXECUTE grants on
-- the SECURITY DEFINER helpers per the convention from
-- 20260501_004_shadow_patients_and_invitations.sql.

begin;

-- Replace UPDATE policies with USING + WITH CHECK pairs.
drop policy if exists gyms_update on public.gyms;
create policy gyms_update on public.gyms
  for update
  using (
    owner_profile_id = (select id from public.profiles where user_id = auth.uid())
    or public.is_apex_admin()
  )
  with check (
    owner_profile_id = (select id from public.profiles where user_id = auth.uid())
    or public.is_apex_admin()
  );

drop policy if exists gym_members_update on public.gym_members;
create policy gym_members_update on public.gym_members
  for update
  using (
    public.is_gym_staff(gym_id, 'owner')
    or public.is_gym_staff(gym_id, 'manager')
    or public.is_apex_admin()
  )
  with check (
    public.is_gym_staff(gym_id, 'owner')
    or public.is_gym_staff(gym_id, 'manager')
    or public.is_apex_admin()
  );

drop policy if exists gym_staff_update on public.gym_staff;
create policy gym_staff_update on public.gym_staff
  for update
  using (
    public.is_gym_staff(gym_id, 'owner')
    or public.is_apex_admin()
  )
  with check (
    public.is_gym_staff(gym_id, 'owner')
    or public.is_apex_admin()
  );

-- Tighten EXECUTE grants on SECURITY DEFINER helpers.
revoke all on function public.is_gym_staff(uuid, text) from public;
grant execute on function public.is_gym_staff(uuid, text) to authenticated, service_role;

revoke all on function public.is_apex_admin() from public;
grant execute on function public.is_apex_admin() to authenticated, service_role;

commit;
