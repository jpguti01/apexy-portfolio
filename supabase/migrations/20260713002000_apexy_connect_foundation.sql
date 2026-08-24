-- Apexy Connect foundation
-- First-party platform layer for third-party apps to connect to Apexy with
-- user consent, scoped tokens, audit logs and canonical imported records.

-- =========================================================
-- Daily check-ins: API becomes a first-class ingestion channel.
-- =========================================================
alter table public.daily_checkins
  drop constraint if exists daily_checkins_source_check;

alter table public.daily_checkins
  add constraint daily_checkins_source_check
  check (source in ('app', 'whatsapp', 'apple_health', 'google_fit', 'wearable', 'streak_save', 'api'));

comment on column public.daily_checkins.source is
  'Canal de entrada do check-in. api = Apexy Connect/public API; streak_save = pseudo check-in do sistema.';

-- =========================================================
-- OAuth clients / developer apps
-- =========================================================
create table if not exists public.connect_apps (
  id uuid primary key default gen_random_uuid(),
  owner_profile_id uuid not null references public.profiles(id) on delete cascade,
  owner_doctor_id uuid references public.doctors(id) on delete set null,
  name text not null check (char_length(name) between 2 and 80),
  description text,
  website_url text,
  support_email text,
  logo_url text,
  client_id text not null unique default ('apx_client_' || encode(gen_random_bytes(16), 'hex')),
  client_secret_hash text not null,
  client_secret_prefix text not null,
  allowed_scopes text[] not null default array[
    'read:profile',
    'read:activities',
    'write:activities',
    'read:biometrics',
    'write:biometrics',
    'read:sleep',
    'write:sleep'
  ]::text[],
  status text not null default 'sandbox'
    check (status in ('sandbox', 'review', 'active', 'suspended', 'revoked')),
  production_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  revoked_at timestamptz
);

create index if not exists connect_apps_owner_idx
  on public.connect_apps(owner_profile_id, created_at desc);

create index if not exists connect_apps_client_id_idx
  on public.connect_apps(client_id)
  where revoked_at is null;

create trigger trg_connect_apps_updated_at
  before update on public.connect_apps
  for each row execute function public.set_updated_at();

create table if not exists public.connect_app_redirect_uris (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.connect_apps(id) on delete cascade,
  redirect_uri text not null,
  created_at timestamptz not null default now(),
  unique (app_id, redirect_uri),
  check (
    redirect_uri ~ '^https://'
    or redirect_uri ~ '^apexy[a-z0-9+.-]*://'
    or redirect_uri ~ '^http://localhost(:[0-9]+)?/'
    or redirect_uri ~ '^http://127\.0\.0\.1(:[0-9]+)?/'
  )
);

create index if not exists connect_app_redirect_uris_app_idx
  on public.connect_app_redirect_uris(app_id);

create table if not exists public.connect_app_webhooks (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.connect_apps(id) on delete cascade,
  url text not null check (url ~ '^https://'),
  events text[] not null default '{}'::text[],
  secret text not null,
  active boolean not null default true,
  last_delivery_at timestamptz,
  last_delivery_status text check (last_delivery_status is null or last_delivery_status in ('success', 'failed')),
  created_at timestamptz not null default now()
);

create index if not exists connect_app_webhooks_app_idx
  on public.connect_app_webhooks(app_id);

-- =========================================================
-- User consent and OAuth credentials
-- =========================================================
create table if not exists public.connect_consents (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.connect_apps(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  scopes text[] not null,
  status text not null default 'active' check (status in ('active', 'revoked')),
  consented_at timestamptz not null default now(),
  revoked_at timestamptz,
  last_used_at timestamptz,
  unique (app_id, patient_id)
);

create index if not exists connect_consents_patient_idx
  on public.connect_consents(patient_id, consented_at desc);

create index if not exists connect_consents_app_idx
  on public.connect_consents(app_id, consented_at desc);

create table if not exists public.connect_authorization_codes (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique,
  app_id uuid not null references public.connect_apps(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  redirect_uri text not null,
  scopes text[] not null,
  state text,
  code_challenge text,
  code_challenge_method text check (code_challenge_method is null or code_challenge_method in ('plain', 'S256')),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists connect_authorization_codes_app_idx
  on public.connect_authorization_codes(app_id, created_at desc);

create table if not exists public.connect_access_tokens (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  token_prefix text not null,
  app_id uuid not null references public.connect_apps(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  consent_id uuid references public.connect_consents(id) on delete set null,
  scopes text[] not null,
  expires_at timestamptz not null,
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists connect_access_tokens_hash_idx
  on public.connect_access_tokens(token_hash)
  where revoked_at is null;

create index if not exists connect_access_tokens_patient_idx
  on public.connect_access_tokens(patient_id, created_at desc);

create table if not exists public.connect_refresh_tokens (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  token_prefix text not null,
  app_id uuid not null references public.connect_apps(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  consent_id uuid references public.connect_consents(id) on delete set null,
  scopes text[] not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists connect_refresh_tokens_hash_idx
  on public.connect_refresh_tokens(token_hash)
  where revoked_at is null;

-- =========================================================
-- Canonical imported data
-- =========================================================
create table if not exists public.connect_activity_records (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.connect_apps(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  external_id text,
  kind text not null default 'workout'
    check (kind in ('workout', 'run', 'ride', 'walk', 'swim', 'strength', 'mobility', 'sport', 'other')),
  title text,
  source_name text,
  occurred_at timestamptz not null,
  started_at timestamptz,
  completed_at timestamptz,
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  distance_meters numeric check (distance_meters is null or distance_meters >= 0),
  calories_kcal numeric check (calories_kcal is null or calories_kcal >= 0),
  steps integer check (steps is null or steps >= 0),
  heart_rate_avg_bpm integer check (heart_rate_avg_bpm is null or heart_rate_avg_bpm between 20 and 240),
  heart_rate_max_bpm integer check (heart_rate_max_bpm is null or heart_rate_max_bpm between 20 and 260),
  elevation_gain_meters numeric,
  privacy text not null default 'private' check (privacy in ('private', 'specialist', 'followers', 'public')),
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (app_id, patient_id, external_id)
);

create trigger trg_connect_activity_records_updated_at
  before update on public.connect_activity_records
  for each row execute function public.set_updated_at();

create index if not exists connect_activity_records_patient_time_idx
  on public.connect_activity_records(patient_id, occurred_at desc);

create table if not exists public.connect_biometric_records (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.connect_apps(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  external_id text,
  metric text not null
    check (metric in ('weight_kg', 'body_fat_percent', 'resting_hr_bpm', 'hrv_ms', 'steps', 'glucose_mg_dl', 'blood_pressure_systolic', 'blood_pressure_diastolic', 'recovery_score', 'readiness_score', 'custom')),
  value numeric not null,
  unit text,
  recorded_at timestamptz not null,
  source_name text,
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (app_id, patient_id, metric, external_id)
);

create index if not exists connect_biometric_records_patient_metric_idx
  on public.connect_biometric_records(patient_id, metric, recorded_at desc);

create table if not exists public.connect_sleep_records (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.connect_apps(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  external_id text,
  sleep_start timestamptz not null,
  sleep_end timestamptz not null,
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  sleep_score integer check (sleep_score is null or sleep_score between 0 and 100),
  recovery_score integer check (recovery_score is null or recovery_score between 0 and 100),
  resting_hr_bpm integer check (resting_hr_bpm is null or resting_hr_bpm between 20 and 240),
  hrv_ms numeric check (hrv_ms is null or hrv_ms >= 0),
  source_name text,
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (app_id, patient_id, external_id)
);

create index if not exists connect_sleep_records_patient_time_idx
  on public.connect_sleep_records(patient_id, sleep_end desc);

create table if not exists public.connect_finance_records (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.connect_apps(id) on delete cascade,
  patient_id uuid references public.patients(id) on delete set null,
  doctor_id uuid references public.doctors(id) on delete set null,
  external_id text,
  kind text not null check (kind in ('payment', 'subscription', 'invoice', 'payout', 'refund', 'commission', 'other')),
  direction text not null check (direction in ('in', 'out', 'neutral')),
  amount_cents integer check (amount_cents is null or amount_cents >= 0),
  currency text not null default 'BRL',
  status text,
  occurred_at timestamptz not null,
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (app_id, external_id)
);

create table if not exists public.connect_management_events (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.connect_apps(id) on delete cascade,
  patient_id uuid references public.patients(id) on delete set null,
  doctor_id uuid references public.doctors(id) on delete set null,
  external_id text,
  entity_type text not null check (entity_type in ('patient', 'appointment', 'task', 'lead', 'team', 'inventory', 'document', 'other')),
  action text not null check (char_length(action) between 2 and 80),
  title text,
  occurred_at timestamptz not null default now(),
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (app_id, external_id)
);

-- =========================================================
-- Audit
-- =========================================================
create table if not exists public.connect_api_audit_logs (
  id uuid primary key default gen_random_uuid(),
  app_id uuid references public.connect_apps(id) on delete set null,
  patient_id uuid references public.patients(id) on delete set null,
  access_token_id uuid references public.connect_access_tokens(id) on delete set null,
  method text not null,
  path text not null,
  scope text,
  status_code integer,
  idempotency_key text,
  request_hash text,
  error text,
  created_at timestamptz not null default now()
);

create index if not exists connect_api_audit_logs_app_idx
  on public.connect_api_audit_logs(app_id, created_at desc);

create index if not exists connect_api_audit_logs_patient_idx
  on public.connect_api_audit_logs(patient_id, created_at desc);

-- =========================================================
-- RLS
-- =========================================================
alter table public.connect_apps enable row level security;
alter table public.connect_app_redirect_uris enable row level security;
alter table public.connect_app_webhooks enable row level security;
alter table public.connect_consents enable row level security;
alter table public.connect_authorization_codes enable row level security;
alter table public.connect_access_tokens enable row level security;
alter table public.connect_refresh_tokens enable row level security;
alter table public.connect_activity_records enable row level security;
alter table public.connect_biometric_records enable row level security;
alter table public.connect_sleep_records enable row level security;
alter table public.connect_finance_records enable row level security;
alter table public.connect_management_events enable row level security;
alter table public.connect_api_audit_logs enable row level security;

drop policy if exists connect_apps_owner_all on public.connect_apps;
create policy connect_apps_owner_all on public.connect_apps
  for all to authenticated
  using (
    owner_profile_id in (select id from public.profiles where user_id = auth.uid())
  )
  with check (
    owner_profile_id in (select id from public.profiles where user_id = auth.uid())
  );

drop policy if exists connect_redirect_uris_owner_all on public.connect_app_redirect_uris;
create policy connect_redirect_uris_owner_all on public.connect_app_redirect_uris
  for all to authenticated
  using (
    app_id in (
      select id from public.connect_apps
      where owner_profile_id in (select id from public.profiles where user_id = auth.uid())
    )
  )
  with check (
    app_id in (
      select id from public.connect_apps
      where owner_profile_id in (select id from public.profiles where user_id = auth.uid())
    )
  );

drop policy if exists connect_app_webhooks_owner_all on public.connect_app_webhooks;
create policy connect_app_webhooks_owner_all on public.connect_app_webhooks
  for all to authenticated
  using (
    app_id in (
      select id from public.connect_apps
      where owner_profile_id in (select id from public.profiles where user_id = auth.uid())
    )
  )
  with check (
    app_id in (
      select id from public.connect_apps
      where owner_profile_id in (select id from public.profiles where user_id = auth.uid())
    )
  );

drop policy if exists connect_consents_patient_select_update on public.connect_consents;
create policy connect_consents_patient_select_update on public.connect_consents
  for select to authenticated
  using (
    patient_id in (
      select p.id from public.patients p
      join public.profiles pr on pr.id = p.profile_id
      where pr.user_id = auth.uid()
    )
    or app_id in (
      select id from public.connect_apps
      where owner_profile_id in (select id from public.profiles where user_id = auth.uid())
    )
  );

drop policy if exists connect_consents_patient_revoke on public.connect_consents;
create policy connect_consents_patient_revoke on public.connect_consents
  for update to authenticated
  using (
    patient_id in (
      select p.id from public.patients p
      join public.profiles pr on pr.id = p.profile_id
      where pr.user_id = auth.uid()
    )
  )
  with check (
    patient_id in (
      select p.id from public.patients p
      join public.profiles pr on pr.id = p.profile_id
      where pr.user_id = auth.uid()
    )
  );

drop policy if exists connect_activity_records_patient_select on public.connect_activity_records;
create policy connect_activity_records_patient_select on public.connect_activity_records
  for select to authenticated
  using (
    patient_id in (
      select p.id from public.patients p
      join public.profiles pr on pr.id = p.profile_id
      where pr.user_id = auth.uid()
    )
  );

drop policy if exists connect_biometric_records_patient_select on public.connect_biometric_records;
create policy connect_biometric_records_patient_select on public.connect_biometric_records
  for select to authenticated
  using (
    patient_id in (
      select p.id from public.patients p
      join public.profiles pr on pr.id = p.profile_id
      where pr.user_id = auth.uid()
    )
  );

drop policy if exists connect_sleep_records_patient_select on public.connect_sleep_records;
create policy connect_sleep_records_patient_select on public.connect_sleep_records
  for select to authenticated
  using (
    patient_id in (
      select p.id from public.patients p
      join public.profiles pr on pr.id = p.profile_id
      where pr.user_id = auth.uid()
    )
  );

drop policy if exists connect_finance_records_owner_select on public.connect_finance_records;
create policy connect_finance_records_owner_select on public.connect_finance_records
  for select to authenticated
  using (
    patient_id in (
      select p.id from public.patients p
      join public.profiles pr on pr.id = p.profile_id
      where pr.user_id = auth.uid()
    )
    or doctor_id in (
      select d.id from public.doctors d
      join public.profiles pr on pr.id = d.profile_id
      where pr.user_id = auth.uid()
    )
  );

drop policy if exists connect_management_events_owner_select on public.connect_management_events;
create policy connect_management_events_owner_select on public.connect_management_events
  for select to authenticated
  using (
    patient_id in (
      select p.id from public.patients p
      join public.profiles pr on pr.id = p.profile_id
      where pr.user_id = auth.uid()
    )
    or doctor_id in (
      select d.id from public.doctors d
      join public.profiles pr on pr.id = d.profile_id
      where pr.user_id = auth.uid()
    )
  );

comment on table public.connect_apps is
  'Apexy Connect developer apps. Third parties use client_id/client_secret plus user consent to access scoped APIs.';
comment on table public.connect_activity_records is
  'Canonical external activities imported through Apexy Connect; feeds and analytics can render from here.';
comment on table public.connect_api_audit_logs is
  'Append-only-ish audit trail for public API calls. Raw tokens and raw IPs are never stored.';
