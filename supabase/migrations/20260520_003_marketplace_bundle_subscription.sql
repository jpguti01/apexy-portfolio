-- supabase/migrations/20260520_003_marketplace_bundle_subscription.sql
begin;

-- 1) Faixa de preço permitido por especialidade
create table public.specialty_pricing_rules (
  specialty          text primary key,
  display_name       text not null,
  min_price_cents    int  not null check (min_price_cents > 0),
  max_price_cents    int  not null check (max_price_cents >= min_price_cents),
  platform_fee_pct   numeric(5,2) not null check (platform_fee_pct >= 0 and platform_fee_pct <= 100),
  active             boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

-- 2) "Equipe" do paciente como entidade de billing
create table public.patient_subscriptions (
  id                    uuid primary key default gen_random_uuid(),
  patient_id            uuid not null references public.patients(id) on delete cascade,
  status                text not null check (status in ('active','past_due','canceled')),
  current_period_start  date,
  current_period_end    date,
  next_charge_at        timestamptz,
  total_cents           int,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index idx_patient_subscriptions_patient on public.patient_subscriptions(patient_id);
create index idx_patient_subscriptions_next_charge
  on public.patient_subscriptions(next_charge_at) where status = 'active';

-- 3) Mudanças pendentes (schema-only no MVP — UI sem botões)
create table public.patient_subscription_pending_changes (
  id              uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.patient_subscriptions(id) on delete cascade,
  change_type     text not null check (change_type in ('add','remove')),
  doctor_id       uuid not null references public.doctors(id),
  effective_at    date not null,
  applied         boolean not null default false,
  created_at      timestamptz not null default now()
);

create index idx_pending_changes_subscription
  on public.patient_subscription_pending_changes(subscription_id) where applied = false;

-- 4) ALTERs aditivos
alter table public.doctors
  add column monthly_price_cents int,
  add column pricing_published_at timestamptz;

alter table public.specialist_assignments
  add column subscription_id uuid references public.patient_subscriptions(id);

create index idx_specialist_assignments_subscription
  on public.specialist_assignments(subscription_id) where subscription_id is not null;

alter table public.payments
  add column subscription_id uuid references public.patient_subscriptions(id),
  add column period_start date,
  add column period_end date;

create index idx_payments_subscription on public.payments(subscription_id) where subscription_id is not null;

-- 5) RLS
alter table public.specialty_pricing_rules enable row level security;
alter table public.patient_subscriptions enable row level security;
alter table public.patient_subscription_pending_changes enable row level security;

-- specialty_pricing_rules: read público (paciente vê faixa antes de checkout)
create policy specialty_pricing_rules_read on public.specialty_pricing_rules
  for select using (true);

-- patient_subscriptions: paciente lê só a própria; doctors lêem onde têm assignment ativo
create policy patient_subscriptions_owner_read on public.patient_subscriptions
  for select using (
    patient_id in (
      select id from public.patients
      where profile_id in (select id from public.profiles where user_id = auth.uid())
    )
  );

create policy patient_subscriptions_doctor_read on public.patient_subscriptions
  for select using (
    id in (
      select subscription_id from public.specialist_assignments sa
      where sa.doctor_id in (
        select d.id from public.doctors d
        join public.profiles p on p.id = d.profile_id
        where p.user_id = auth.uid()
      )
      and sa.ended_at is null
    )
  );

create policy patient_subscriptions_admin_all on public.patient_subscriptions
  for all using (
    exists (select 1 from public.profiles where user_id = auth.uid() and role = 'admin')
  );

-- pending_changes: mesmo escopo do parent
create policy pending_changes_via_subscription on public.patient_subscription_pending_changes
  for select using (
    subscription_id in (
      select id from public.patient_subscriptions
      where patient_id in (
        select id from public.patients
        where profile_id in (select id from public.profiles where user_id = auth.uid())
      )
    )
  );

create policy pending_changes_admin_all on public.patient_subscription_pending_changes
  for all using (
    exists (select 1 from public.profiles where user_id = auth.uid() and role = 'admin')
  );

-- 6) Seed inicial
insert into public.specialty_pricing_rules
  (specialty, display_name, min_price_cents, max_price_cents, platform_fee_pct)
values
  ('nutricionista', 'Nutricionista',    8000, 30000, 25.00),
  ('personal',      'Personal Trainer', 7000, 25000, 25.00);

commit;
