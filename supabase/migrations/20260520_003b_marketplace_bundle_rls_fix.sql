begin;

-- Fix 1: admin write policy on specialty_pricing_rules
-- (read policy 'specialty_pricing_rules_read' já existe; falta INSERT/UPDATE/DELETE)
create policy specialty_pricing_rules_admin_write on public.specialty_pricing_rules
  for all using (
    exists (select 1 from public.profiles where user_id = auth.uid() and role = 'admin')
  )
  with check (
    exists (select 1 from public.profiles where user_id = auth.uid() and role = 'admin')
  );

-- Fix 2: doctor read policy em patient_subscription_pending_changes
-- (espelha patient_subscriptions_doctor_read no parent)
create policy pending_changes_doctor_read on public.patient_subscription_pending_changes
  for select using (
    subscription_id in (
      select sa.subscription_id from public.specialist_assignments sa
      join public.doctors d on d.id = sa.doctor_id
      join public.profiles p on p.id = d.profile_id
      where p.user_id = auth.uid()
        and sa.ended_at is null
        and sa.subscription_id is not null
    )
  );

-- Fix 3: unique parcial em patient_subscriptions(patient_id)
-- garante 1 subscription "viva" por paciente (active ou past_due)
create unique index idx_patient_subscriptions_one_active_per_patient
  on public.patient_subscriptions(patient_id)
  where status in ('active', 'past_due');

commit;
