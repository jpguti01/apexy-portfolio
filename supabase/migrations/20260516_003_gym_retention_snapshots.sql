-- supabase/migrations/20260516_003_gym_retention_snapshots.sql
begin;

create table if not exists public.gym_retention_snapshots (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  snapshot_date date not null,
  total_members int not null default 0,
  app_installed_count int not null default 0,
  app_active_count int not null default 0,
  adoption_rate_pct int not null default 0,
  weekly_active_rate_pct int not null default 0,
  app_active_churn_pct int not null default 0,
  app_inactive_churn_pct int not null default 0,
  churn_diff_pct int not null default 0,
  computed_at timestamptz not null default now(),
  unique (gym_id, snapshot_date)
);

create index if not exists idx_gym_retention_snapshots_gym on public.gym_retention_snapshots(gym_id, snapshot_date desc);

alter table public.gym_retention_snapshots enable row level security;

create policy gym_retention_snapshots_select on public.gym_retention_snapshots for select using (
  public.is_gym_staff(gym_id) or public.is_apex_admin()
);

create policy gym_retention_snapshots_insert on public.gym_retention_snapshots for insert with check (
  public.is_apex_admin()
);

commit;
