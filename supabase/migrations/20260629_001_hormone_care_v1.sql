-- Centro de Acompanhamento Hormonal v1.
-- Escopo adulto: TRT prescrita e reducao de danos para uso declarado de EAA.

create table if not exists public.hormone_care_profiles (
  patient_id uuid primary key references public.patients(id) on delete cascade,
  pathway text not null check (pathway in ('trt_prescribed', 'aas_harm_reduction')),
  status text not null default 'active' check (status in ('active', 'paused', 'archived')),
  medical_supervision boolean not null default false,
  prescriber_name text,
  indication text,
  started_on date,
  fertility_goal text not null default 'unsure' check (fertility_goal in ('now', 'future', 'none', 'unsure')),
  competitive_athlete boolean not null default false,
  consent_at timestamptz not null,
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.hormone_therapies (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  name text not null,
  category text not null check (category in ('testosterone', 'anabolic_androgenic_steroid', 'supporting_medication', 'other')),
  route text not null check (route in ('injectable', 'transdermal', 'oral', 'implant', 'nasal', 'other')),
  dose_value numeric(12, 3) check (dose_value is null or (dose_value > 0 and dose_value <= 100000)),
  dose_unit text check (dose_unit is null or dose_unit in ('mg', 'mcg', 'g', 'ml', 'iu', 'other')),
  frequency_label text,
  medically_prescribed boolean not null default false,
  started_on date,
  ended_on date,
  active boolean not null default true,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ended_on is null or started_on is null or ended_on >= started_on)
);

create table if not exists public.hormone_checkins (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  checkin_date date not null,
  energy smallint check (energy is null or energy between 1 and 5),
  mood smallint check (mood is null or mood between 1 and 5),
  libido smallint check (libido is null or libido between 1 and 5),
  sleep_quality smallint check (sleep_quality is null or sleep_quality between 1 and 5),
  recovery smallint check (recovery is null or recovery between 1 and 5),
  systolic_bp smallint check (systolic_bp is null or systolic_bp between 60 and 260),
  diastolic_bp smallint check (diastolic_bp is null or diastolic_bp between 30 and 160),
  symptoms text[] not null default '{}',
  notes text,
  source text not null check (source in ('patient', 'doctor')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (patient_id, checkin_date)
);

create index if not exists hormone_therapies_patient_active_idx
  on public.hormone_therapies(patient_id, active, created_at desc);
create index if not exists hormone_checkins_patient_date_idx
  on public.hormone_checkins(patient_id, checkin_date desc);

drop trigger if exists hormone_care_profiles_updated_at on public.hormone_care_profiles;
create trigger hormone_care_profiles_updated_at
  before update on public.hormone_care_profiles
  for each row execute function public.set_updated_at();

drop trigger if exists hormone_therapies_updated_at on public.hormone_therapies;
create trigger hormone_therapies_updated_at
  before update on public.hormone_therapies
  for each row execute function public.set_updated_at();

drop trigger if exists hormone_checkins_updated_at on public.hormone_checkins;
create trigger hormone_checkins_updated_at
  before update on public.hormone_checkins
  for each row execute function public.set_updated_at();

alter table public.hormone_care_profiles enable row level security;
alter table public.hormone_therapies enable row level security;
alter table public.hormone_checkins enable row level security;

drop policy if exists hormone_care_profiles_read on public.hormone_care_profiles;
create policy hormone_care_profiles_read on public.hormone_care_profiles for select using (
  get_my_role() = 'admin'
  or (get_my_role() = 'patient' and patient_id = get_my_patient_id())
  or (get_my_role() = 'doctor' and patient_id in (
    select id from public.patients where assigned_doctor_id = get_my_doctor_id()
  ))
);

drop policy if exists hormone_care_profiles_write on public.hormone_care_profiles;
create policy hormone_care_profiles_write on public.hormone_care_profiles for all
using (
  get_my_role() = 'admin'
  or (get_my_role() = 'patient' and patient_id = get_my_patient_id())
  or (get_my_role() = 'doctor' and patient_id in (
    select id from public.patients where assigned_doctor_id = get_my_doctor_id()
  ))
)
with check (
  get_my_role() = 'admin'
  or (get_my_role() = 'patient' and patient_id = get_my_patient_id())
  or (get_my_role() = 'doctor' and patient_id in (
    select id from public.patients where assigned_doctor_id = get_my_doctor_id()
  ))
);

drop policy if exists hormone_therapies_read on public.hormone_therapies;
create policy hormone_therapies_read on public.hormone_therapies for select using (
  get_my_role() = 'admin'
  or (get_my_role() = 'patient' and patient_id = get_my_patient_id())
  or (get_my_role() = 'doctor' and patient_id in (
    select id from public.patients where assigned_doctor_id = get_my_doctor_id()
  ))
);

drop policy if exists hormone_therapies_write on public.hormone_therapies;
create policy hormone_therapies_write on public.hormone_therapies for all
using (
  get_my_role() = 'admin'
  or (get_my_role() = 'patient' and patient_id = get_my_patient_id())
  or (get_my_role() = 'doctor' and patient_id in (
    select id from public.patients where assigned_doctor_id = get_my_doctor_id()
  ))
)
with check (
  get_my_role() = 'admin'
  or (get_my_role() = 'patient' and patient_id = get_my_patient_id())
  or (get_my_role() = 'doctor' and patient_id in (
    select id from public.patients where assigned_doctor_id = get_my_doctor_id()
  ))
);

drop policy if exists hormone_checkins_read on public.hormone_checkins;
create policy hormone_checkins_read on public.hormone_checkins for select using (
  get_my_role() = 'admin'
  or (get_my_role() = 'patient' and patient_id = get_my_patient_id())
  or (get_my_role() = 'doctor' and patient_id in (
    select id from public.patients where assigned_doctor_id = get_my_doctor_id()
  ))
);

drop policy if exists hormone_checkins_write on public.hormone_checkins;
create policy hormone_checkins_write on public.hormone_checkins for all
using (
  get_my_role() = 'admin'
  or (get_my_role() = 'patient' and patient_id = get_my_patient_id())
  or (get_my_role() = 'doctor' and patient_id in (
    select id from public.patients where assigned_doctor_id = get_my_doctor_id()
  ))
)
with check (
  get_my_role() = 'admin'
  or (get_my_role() = 'patient' and patient_id = get_my_patient_id())
  or (get_my_role() = 'doctor' and patient_id in (
    select id from public.patients where assigned_doctor_id = get_my_doctor_id()
  ))
);

grant select, insert, update on public.hormone_care_profiles to authenticated;
grant select, insert, update on public.hormone_therapies to authenticated;
grant select, insert, update on public.hormone_checkins to authenticated;
revoke delete on public.hormone_care_profiles from authenticated;
revoke delete on public.hormone_therapies from authenticated;
revoke delete on public.hormone_checkins from authenticated;

comment on table public.hormone_care_profiles is
  'Opt-in adulto para acompanhamento hormonal; nao representa prescricao ou validacao de uso.';
comment on column public.hormone_therapies.dose_value is
  'Registro declarado pelo paciente/profissional. Nunca deve ser usado pela IA para recomendar dose.';
