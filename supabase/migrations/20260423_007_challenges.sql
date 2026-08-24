-- ============================================================
-- DESAFIOS (challenges + user_challenges)
-- Sistema gamificado de metas com XP. Catalogo estatico (seed),
-- participacao por periodo (day/week/month) por paciente.
-- ============================================================

create table if not exists public.challenges (
  id           uuid primary key default uuid_generate_v4(),
  slug         text not null unique,
  scope        text not null check (scope in ('daily', 'weekly', 'monthly')),
  title        text not null,
  description  text not null,
  icon         text not null check (icon in ('water', 'utensils', 'dumbbell', 'flame', 'heart', 'moon', 'trophy')),
  metric       text not null check (metric in (
    'water_ml_today',
    'meals_completed_today',
    'workouts_week',
    'checkin_days_week',
    'sleep_7h_days_week',
    'hydration_days_month'
  )),
  target_value numeric not null check (target_value > 0),
  reward_xp    integer not null default 0 check (reward_xp >= 0),
  active       boolean not null default true,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now()
);

create index if not exists idx_challenges_active_scope on public.challenges(active, scope, sort_order);

create table if not exists public.user_challenges (
  id            uuid primary key default uuid_generate_v4(),
  patient_id    uuid not null references public.patients(id) on delete cascade,
  challenge_id  uuid not null references public.challenges(id) on delete cascade,
  period_key    text not null,
  joined_at     timestamptz not null default now(),
  completed_at  timestamptz,
  unique (patient_id, challenge_id, period_key)
);

create index if not exists idx_user_challenges_patient_period on public.user_challenges(patient_id, period_key);
create index if not exists idx_user_challenges_completed on public.user_challenges(patient_id, completed_at) where completed_at is not null;

-- RLS
alter table public.challenges enable row level security;
alter table public.user_challenges enable row level security;

-- Catalogo: leitura publica (qualquer autenticado)
drop policy if exists "challenges_read" on public.challenges;
create policy "challenges_read" on public.challenges
  for select to authenticated
  using (true);

-- user_challenges: paciente le/escreve as proprias
drop policy if exists "user_challenges_select_own" on public.user_challenges;
create policy "user_challenges_select_own" on public.user_challenges
  for select to authenticated
  using (
    patient_id in (
      select p.id from public.patients p
      join public.profiles pr on pr.id = p.profile_id
      where pr.user_id = auth.uid()
    )
  );

drop policy if exists "user_challenges_insert_own" on public.user_challenges;
create policy "user_challenges_insert_own" on public.user_challenges
  for insert to authenticated
  with check (
    patient_id in (
      select p.id from public.patients p
      join public.profiles pr on pr.id = p.profile_id
      where pr.user_id = auth.uid()
    )
  );

drop policy if exists "user_challenges_update_own" on public.user_challenges;
create policy "user_challenges_update_own" on public.user_challenges
  for update to authenticated
  using (
    patient_id in (
      select p.id from public.patients p
      join public.profiles pr on pr.id = p.profile_id
      where pr.user_id = auth.uid()
    )
  );

drop policy if exists "user_challenges_delete_own" on public.user_challenges;
create policy "user_challenges_delete_own" on public.user_challenges
  for delete to authenticated
  using (
    patient_id in (
      select p.id from public.patients p
      join public.profiles pr on pr.id = p.profile_id
      where pr.user_id = auth.uid()
    )
  );

-- Seed: 6 desafios iniciais
insert into public.challenges (slug, scope, title, description, icon, metric, target_value, reward_xp, sort_order)
values
  ('water-3l-day',         'daily',   'Beber 3L de água hoje',     'Hidratação completa no seu dia.',     'water',    'water_ml_today',       3000, 20,  10),
  ('all-meals-day',        'daily',   'Completar todas as refeições', 'Registre cada refeição do plano.', 'utensils', 'meals_completed_today', 5,  30,  20),
  ('workouts-4-week',      'weekly',  '4 treinos nesta semana',    'Consistência que gera resultado.',   'dumbbell', 'workouts_week',         4,  80,  30),
  ('checkin-7-week',       'weekly',  '7 dias de check-in',        'Semana perfeita de presença.',       'flame',    'checkin_days_week',     7, 100,  40),
  ('sleep-5-week',         'weekly',  'Dormir 7h+ por 5 dias',     'Recuperação é parte do plano.',      'moon',     'sleep_7h_days_week',    5,  60,  50),
  ('hydration-15-month',   'monthly', 'Hidratação em 15 dias',     'Bata a meta de água 15× neste mês.', 'heart',    'hydration_days_month', 15, 250,  60)
on conflict (slug) do nothing;
