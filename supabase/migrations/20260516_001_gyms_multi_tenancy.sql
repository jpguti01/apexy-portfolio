-- supabase/migrations/20260516_001_gyms_multi_tenancy.sql
begin;

create table if not exists public.gyms (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  owner_profile_id uuid not null references public.profiles(id) on delete restrict,
  logo_url text,
  primary_color text,
  city text,
  state text,
  plan_tier text not null default 'pilot' check (plan_tier in ('pilot', 'premium')),
  status text not null default 'active' check (status in ('active', 'inactive', 'churned')),
  created_at timestamptz not null default now()
);

create index if not exists idx_gyms_owner on public.gyms(owner_profile_id);
create index if not exists idx_gyms_status on public.gyms(status) where status = 'active';

create table if not exists public.gym_members (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'inactive', 'suspended')),
  joined_at timestamptz default now(),
  last_seen_at timestamptz,
  source text check (source in ('csv_import', 'manual', 'self_signup')),
  unique (gym_id, patient_id)
);

create index if not exists idx_gym_members_gym on public.gym_members(gym_id);
create index if not exists idx_gym_members_patient on public.gym_members(patient_id);
create index if not exists idx_gym_members_active on public.gym_members(gym_id, status) where status = 'active';

create table if not exists public.gym_staff (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  staff_role text not null check (staff_role in ('owner', 'manager', 'trainer')),
  can_view_all_members boolean not null default false,
  joined_at timestamptz not null default now(),
  unique (gym_id, profile_id)
);

create index if not exists idx_gym_staff_gym on public.gym_staff(gym_id);
create index if not exists idx_gym_staff_profile on public.gym_staff(profile_id);

-- RLS
alter table public.gyms enable row level security;
alter table public.gym_members enable row level security;
alter table public.gym_staff enable row level security;

-- Helper: profile atual é staff da gym (com role opcional)?
create or replace function public.is_gym_staff(p_gym_id uuid, p_required_role text default null)
returns boolean
language sql security definer set search_path = public
as $$
  select exists (
    select 1 from public.gym_staff gs
    join public.profiles p on p.id = gs.profile_id
    where gs.gym_id = p_gym_id
      and p.user_id = auth.uid()
      and (p_required_role is null or gs.staff_role = p_required_role)
  );
$$;

create or replace function public.is_apex_admin()
returns boolean
language sql security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles where user_id = auth.uid() and role = 'admin'
  );
$$;

-- gyms policies
create policy gyms_select on public.gyms for select using (
  owner_profile_id = (select id from public.profiles where user_id = auth.uid())
  or public.is_gym_staff(id)
  or public.is_apex_admin()
);

create policy gyms_insert on public.gyms for insert with check (
  owner_profile_id = (select id from public.profiles where user_id = auth.uid())
  or public.is_apex_admin()
);

create policy gyms_update on public.gyms for update using (
  owner_profile_id = (select id from public.profiles where user_id = auth.uid())
  or public.is_apex_admin()
);

-- gym_members policies
create policy gym_members_select on public.gym_members for select using (
  public.is_gym_staff(gym_id)
  or patient_id in (select id from public.patients where profile_id = (select id from public.profiles where user_id = auth.uid()))
  or public.is_apex_admin()
);

create policy gym_members_insert on public.gym_members for insert with check (
  public.is_gym_staff(gym_id, 'owner')
  or public.is_gym_staff(gym_id, 'manager')
  or public.is_apex_admin()
);

create policy gym_members_update on public.gym_members for update using (
  public.is_gym_staff(gym_id, 'owner')
  or public.is_gym_staff(gym_id, 'manager')
  or public.is_apex_admin()
);

create policy gym_members_delete on public.gym_members for delete using (
  public.is_gym_staff(gym_id, 'owner')
  or public.is_apex_admin()
);

-- gym_staff policies
create policy gym_staff_select on public.gym_staff for select using (
  public.is_gym_staff(gym_id)
  or public.is_apex_admin()
);

create policy gym_staff_insert on public.gym_staff for insert with check (
  public.is_gym_staff(gym_id, 'owner')
  or public.is_apex_admin()
);

create policy gym_staff_update on public.gym_staff for update using (
  public.is_gym_staff(gym_id, 'owner')
  or public.is_apex_admin()
);

create policy gym_staff_delete on public.gym_staff for delete using (
  public.is_gym_staff(gym_id, 'owner')
  or public.is_apex_admin()
);

commit;
