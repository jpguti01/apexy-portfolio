-- supabase/migrations/20260516_004_gym_owner_invites.sql
begin;

create table if not exists public.gym_owner_invites (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  token_hash text not null unique,
  owner_phone text not null,
  owner_name text not null,
  sent_at timestamptz,
  claimed_at timestamptz,
  claimed_by_user_id uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null,
  created_by_admin uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

create index if not exists idx_gym_owner_invites_hash on public.gym_owner_invites(token_hash);
create index if not exists idx_gym_owner_invites_gym on public.gym_owner_invites(gym_id);
create index if not exists idx_gym_owner_invites_pending on public.gym_owner_invites(gym_id) where claimed_at is null;

alter table public.gym_owner_invites enable row level security;

create policy gym_owner_invites_select on public.gym_owner_invites for select using (
  public.is_apex_admin()
  or public.is_gym_staff(gym_id)
);

create policy gym_owner_invites_insert on public.gym_owner_invites for insert with check (
  public.is_apex_admin()
);

create policy gym_owner_invites_update on public.gym_owner_invites for update using (
  public.is_apex_admin()
) with check (
  public.is_apex_admin()
);

commit;
