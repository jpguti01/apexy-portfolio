-- supabase/migrations/20260519_001_apex_admin_memory.sql
begin;

create table public.apex_admin_notes (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  tags text[] not null default '{}',
  related_entity_type text,
  related_entity_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_apex_admin_notes_profile on public.apex_admin_notes(profile_id, created_at desc);
create index idx_apex_admin_notes_tags on public.apex_admin_notes using gin(tags);

create table public.apex_admin_reminders (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  due_at timestamptz,
  completed_at timestamptz,
  related_entity_type text,
  related_entity_id text,
  created_at timestamptz not null default now()
);

create index idx_apex_admin_reminders_pending on public.apex_admin_reminders(profile_id, due_at) where completed_at is null;

alter table public.apex_admin_notes enable row level security;
alter table public.apex_admin_reminders enable row level security;

create policy apex_admin_notes_owner on public.apex_admin_notes for all
  using (profile_id = (select id from public.profiles where user_id = auth.uid()))
  with check (profile_id = (select id from public.profiles where user_id = auth.uid()));

create policy apex_admin_reminders_owner on public.apex_admin_reminders for all
  using (profile_id = (select id from public.profiles where user_id = auth.uid()))
  with check (profile_id = (select id from public.profiles where user_id = auth.uid()));

commit;
