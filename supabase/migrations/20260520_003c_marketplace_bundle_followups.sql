begin;

-- 1) specialist_earnings.source_type aceita 'subscription_bundle'
alter table public.specialist_earnings
  drop constraint specialist_earnings_source_type_check;

alter table public.specialist_earnings
  add constraint specialist_earnings_source_type_check
  check (source_type in ('subscription_pro', 'subscription_master', 'consultation', 'subscription_bundle'));

-- 2) updated_at auto-update em patient_subscriptions e specialty_pricing_rules
create or replace function public.set_updated_at_marketplace()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_patient_subscriptions_updated_at
  before update on public.patient_subscriptions
  for each row execute function public.set_updated_at_marketplace();

create trigger trg_specialty_pricing_rules_updated_at
  before update on public.specialty_pricing_rules
  for each row execute function public.set_updated_at_marketplace();

commit;
