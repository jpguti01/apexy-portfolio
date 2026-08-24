-- ============================================================
-- MIGRATION 001 — Schema inicial
-- Apex — Plataforma de Saúde, Treino & Nutrição
-- ============================================================

-- Habilitar extensão para UUIDs
create extension if not exists "uuid-ossp";

-- ============================================================
-- PROFILES
-- Extensão do auth.users com dados da aplicação
-- ============================================================
create table public.profiles (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  role        text not null check (role in ('patient', 'doctor', 'admin')),
  name        text not null,
  phone       text,
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id)
);

-- ============================================================
-- PATIENTS
-- ============================================================
create table public.patients (
  id          uuid primary key default uuid_generate_v4(),
  profile_id  uuid not null references public.profiles(id) on delete cascade,
  birth_date  date,
  goal        text,
  observations text,
  created_at  timestamptz not null default now(),
  unique (profile_id)
);

-- ============================================================
-- DOCTORS
-- ============================================================
create table public.doctors (
  id          uuid primary key default uuid_generate_v4(),
  profile_id  uuid not null references public.profiles(id) on delete cascade,
  crn         text,
  specialty   text,
  created_at  timestamptz not null default now(),
  unique (profile_id)
);

-- ============================================================
-- AVAILABLE SLOTS
-- Horários disponíveis para agendamento
-- ============================================================
create table public.available_slots (
  id            uuid primary key default uuid_generate_v4(),
  doctor_id     uuid not null references public.doctors(id) on delete cascade,
  date          date not null,
  time          time not null,
  duration_min  integer not null default 50,
  is_available  boolean not null default true,
  created_at    timestamptz not null default now(),
  unique (doctor_id, date, time)
);

-- ============================================================
-- APPOINTMENTS
-- ============================================================
create table public.appointments (
  id          uuid primary key default uuid_generate_v4(),
  patient_id  uuid not null references public.patients(id) on delete cascade,
  doctor_id   uuid not null references public.doctors(id) on delete cascade,
  slot_id     uuid references public.available_slots(id) on delete set null,
  type        text not null check (type in ('primeira_consulta', 'retorno', 'reagendamento')),
  status      text not null default 'pre_reservado'
              check (status in ('pre_reservado', 'aguardando_pagamento', 'confirmed', 'cancelled')),
  notes       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ============================================================
-- PAYMENTS
-- ============================================================
create table public.payments (
  id              uuid primary key default uuid_generate_v4(),
  appointment_id  uuid not null references public.appointments(id) on delete cascade,
  asaas_id        text,
  asaas_link      text,
  amount          numeric(10,2) not null,
  status          text not null default 'pending'
                  check (status in ('pending', 'paid', 'overdue', 'cancelled')),
  paid_at         timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ============================================================
-- BODY COMPOSITIONS
-- Inserido pelo médico após consulta/exame
-- ============================================================
create table public.body_compositions (
  id                  uuid primary key default uuid_generate_v4(),
  patient_id          uuid not null references public.patients(id) on delete cascade,
  recorded_by         uuid not null references public.doctors(id) on delete restrict,
  body_fat_pct        numeric(5,2),
  muscle_mass_kg      numeric(5,2),
  visceral_fat_level  integer,
  recorded_at         timestamptz not null default now()
);

-- ============================================================
-- NUTRITION PLANS
-- ============================================================
create table public.nutrition_plans (
  id          uuid primary key default uuid_generate_v4(),
  patient_id  uuid not null references public.patients(id) on delete cascade,
  doctor_id   uuid not null references public.doctors(id) on delete restrict,
  title       text not null,
  valid_from  date not null,
  valid_until date,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.nutrition_plan_meals (
  id          uuid primary key default uuid_generate_v4(),
  plan_id     uuid not null references public.nutrition_plans(id) on delete cascade,
  meal_type   text not null,   -- cafe_da_manha | lanche | almoco | jantar | ceia
  time        time,
  foods_json  jsonb not null default '[]',
  sort_order  integer not null default 0
);

-- ============================================================
-- DAILY CHECK-INS
-- source: app | whatsapp
-- ============================================================
create table public.daily_checkins (
  id           uuid primary key default uuid_generate_v4(),
  patient_id   uuid not null references public.patients(id) on delete cascade,
  date         date not null,
  weight_kg    numeric(5,2),
  sleep_hours  numeric(4,2),
  trained      boolean,
  mood         integer check (mood between 1 and 5),
  source       text not null default 'app' check (source in ('app', 'whatsapp')),
  created_at   timestamptz not null default now(),
  unique (patient_id, date)
);

-- ============================================================
-- CHAT HISTORIES
-- Memória do agente Nutri (WhatsApp)
-- ============================================================
create table public.chat_histories (
  id          uuid primary key default uuid_generate_v4(),
  patient_id  uuid not null references public.patients(id) on delete cascade,
  role        text not null check (role in ('user', 'assistant')),
  content     text not null,
  created_at  timestamptz not null default now()
);

-- ============================================================
-- UPDATED_AT TRIGGER
-- ============================================================
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger trg_appointments_updated_at
  before update on public.appointments
  for each row execute function public.set_updated_at();

create trigger trg_payments_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

create trigger trg_nutrition_plans_updated_at
  before update on public.nutrition_plans
  for each row execute function public.set_updated_at();

-- ============================================================
-- INDEXES
-- ============================================================
create index idx_appointments_patient    on public.appointments(patient_id);
create index idx_appointments_doctor     on public.appointments(doctor_id);
create index idx_appointments_status     on public.appointments(status);
create index idx_available_slots_doctor  on public.available_slots(doctor_id, date);
create index idx_checkins_patient_date   on public.daily_checkins(patient_id, date desc);
create index idx_chat_histories_patient  on public.chat_histories(patient_id, created_at desc);
create index idx_body_comp_patient       on public.body_compositions(patient_id, recorded_at desc);
create index idx_payments_status         on public.payments(status);
