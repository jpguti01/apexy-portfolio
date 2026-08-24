-- supabase/migrations/20260516_002_gym_member_invites.sql
begin;

create table if not exists public.gym_member_invites (
  id uuid primary key default gen_random_uuid(),
  gym_member_id uuid not null references public.gym_members(id) on delete cascade,
  token_hash text not null unique,
  channel text not null check (channel in ('whatsapp', 'email')),
  sent_at timestamptz,
  claimed_at timestamptz,
  claimed_by_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_gym_member_invites_hash on public.gym_member_invites(token_hash);
create index if not exists idx_gym_member_invites_member on public.gym_member_invites(gym_member_id);

alter table public.gym_member_invites enable row level security;

create policy gym_member_invites_select on public.gym_member_invites for select using (
  exists (
    select 1 from public.gym_members gm
    where gm.id = gym_member_id
      and (public.is_gym_staff(gm.gym_id) or public.is_apex_admin())
  )
);

create policy gym_member_invites_insert on public.gym_member_invites for insert with check (
  exists (
    select 1 from public.gym_members gm
    where gm.id = gym_member_id
      and (public.is_gym_staff(gm.gym_id, 'owner') or public.is_gym_staff(gm.gym_id, 'manager') or public.is_apex_admin())
  )
);

commit;
