-- ============================================================
-- MIGRATION 002 — RLS + Policies
-- ============================================================

-- ============================================================
-- Habilitar RLS em todas as tabelas
-- ============================================================
alter table public.profiles             enable row level security;
alter table public.patients             enable row level security;
alter table public.doctors              enable row level security;
alter table public.available_slots      enable row level security;
alter table public.appointments         enable row level security;
alter table public.payments             enable row level security;
alter table public.body_compositions    enable row level security;
alter table public.nutrition_plans      enable row level security;
alter table public.nutrition_plan_meals enable row level security;
alter table public.daily_checkins       enable row level security;
alter table public.chat_histories       enable row level security;

-- ============================================================
-- Helper: buscar role do usuário autenticado
-- ============================================================
create or replace function public.get_my_role()
returns text as $$
  select role from public.profiles where user_id = auth.uid();
$$ language sql security definer stable;

create or replace function public.get_my_patient_id()
returns uuid as $$
  select pat.id
  from public.patients pat
  join public.profiles pro on pro.id = pat.profile_id
  where pro.user_id = auth.uid();
$$ language sql security definer stable;

create or replace function public.get_my_doctor_id()
returns uuid as $$
  select doc.id
  from public.doctors doc
  join public.profiles pro on pro.id = doc.profile_id
  where pro.user_id = auth.uid();
$$ language sql security definer stable;

-- ============================================================
-- PROFILES
-- ============================================================
-- Usuário vê e edita apenas o próprio perfil
-- Admin vê todos
create policy "profiles_select_own" on public.profiles
  for select using (
    user_id = auth.uid() or public.get_my_role() in ('admin', 'doctor')
  );

create policy "profiles_update_own" on public.profiles
  for update using (user_id = auth.uid());

create policy "profiles_insert_own" on public.profiles
  for insert with check (user_id = auth.uid());

-- ============================================================
-- PATIENTS
-- ============================================================
-- Paciente vê o próprio registro; médico e admin veem todos
create policy "patients_select" on public.patients
  for select using (
    profile_id in (select id from public.profiles where user_id = auth.uid())
    or public.get_my_role() in ('admin', 'doctor')
  );

create policy "patients_insert_own" on public.patients
  for insert with check (
    profile_id in (select id from public.profiles where user_id = auth.uid())
    or public.get_my_role() = 'admin'
  );

create policy "patients_update" on public.patients
  for update using (
    profile_id in (select id from public.profiles where user_id = auth.uid())
    or public.get_my_role() in ('admin', 'doctor')
  );

-- ============================================================
-- DOCTORS
-- ============================================================
create policy "doctors_select" on public.doctors
  for select using (
    profile_id in (select id from public.profiles where user_id = auth.uid())
    or public.get_my_role() in ('admin', 'patient')
  );

create policy "doctors_insert" on public.doctors
  for insert with check (public.get_my_role() = 'admin');

create policy "doctors_update" on public.doctors
  for update using (
    profile_id in (select id from public.profiles where user_id = auth.uid())
    or public.get_my_role() = 'admin'
  );

-- ============================================================
-- AVAILABLE SLOTS
-- ============================================================
-- Todos autenticados podem ver slots disponíveis
create policy "slots_select" on public.available_slots
  for select using (auth.role() = 'authenticated');

-- Apenas médico dono ou admin gerencia slots
create policy "slots_insert" on public.available_slots
  for insert with check (
    doctor_id = public.get_my_doctor_id()
    or public.get_my_role() = 'admin'
  );

create policy "slots_update" on public.available_slots
  for update using (
    doctor_id = public.get_my_doctor_id()
    or public.get_my_role() = 'admin'
  );

create policy "slots_delete" on public.available_slots
  for delete using (
    doctor_id = public.get_my_doctor_id()
    or public.get_my_role() = 'admin'
  );

-- ============================================================
-- APPOINTMENTS
-- ============================================================
create policy "appointments_select" on public.appointments
  for select using (
    patient_id = public.get_my_patient_id()
    or doctor_id = public.get_my_doctor_id()
    or public.get_my_role() = 'admin'
  );

create policy "appointments_insert" on public.appointments
  for insert with check (
    patient_id = public.get_my_patient_id()
    or public.get_my_role() = 'admin'
  );

create policy "appointments_update" on public.appointments
  for update using (
    patient_id = public.get_my_patient_id()
    or doctor_id = public.get_my_doctor_id()
    or public.get_my_role() = 'admin'
  );

-- ============================================================
-- PAYMENTS
-- ============================================================
create policy "payments_select" on public.payments
  for select using (
    appointment_id in (
      select id from public.appointments
      where patient_id = public.get_my_patient_id()
    )
    or public.get_my_role() in ('admin', 'doctor')
  );

create policy "payments_insert" on public.payments
  for insert with check (public.get_my_role() in ('admin', 'doctor'));

create policy "payments_update" on public.payments
  for update using (public.get_my_role() in ('admin', 'doctor'));

-- ============================================================
-- BODY COMPOSITIONS
-- ============================================================
create policy "body_comp_select" on public.body_compositions
  for select using (
    patient_id = public.get_my_patient_id()
    or public.get_my_role() in ('admin', 'doctor')
  );

create policy "body_comp_insert" on public.body_compositions
  for insert with check (public.get_my_role() in ('admin', 'doctor'));

-- ============================================================
-- NUTRITION PLANS
-- ============================================================
create policy "nutrition_plans_select" on public.nutrition_plans
  for select using (
    patient_id = public.get_my_patient_id()
    or public.get_my_role() in ('admin', 'doctor')
  );

create policy "nutrition_plans_insert" on public.nutrition_plans
  for insert with check (public.get_my_role() in ('admin', 'doctor'));

create policy "nutrition_plans_update" on public.nutrition_plans
  for update using (public.get_my_role() in ('admin', 'doctor'));

-- ============================================================
-- NUTRITION PLAN MEALS
-- ============================================================
create policy "meals_select" on public.nutrition_plan_meals
  for select using (
    plan_id in (
      select id from public.nutrition_plans
      where patient_id = public.get_my_patient_id()
        or public.get_my_role() in ('admin', 'doctor')
    )
  );

create policy "meals_insert" on public.nutrition_plan_meals
  for insert with check (public.get_my_role() in ('admin', 'doctor'));

create policy "meals_update" on public.nutrition_plan_meals
  for update using (public.get_my_role() in ('admin', 'doctor'));

create policy "meals_delete" on public.nutrition_plan_meals
  for delete using (public.get_my_role() in ('admin', 'doctor'));

-- ============================================================
-- DAILY CHECK-INS
-- ============================================================
create policy "checkins_select" on public.daily_checkins
  for select using (
    patient_id = public.get_my_patient_id()
    or public.get_my_role() in ('admin', 'doctor')
  );

-- Paciente insere pelo app; service_role pelo webhook (WhatsApp)
create policy "checkins_insert" on public.daily_checkins
  for insert with check (
    patient_id = public.get_my_patient_id()
    or public.get_my_role() = 'admin'
  );

create policy "checkins_update" on public.daily_checkins
  for update using (
    patient_id = public.get_my_patient_id()
    or public.get_my_role() = 'admin'
  );

-- ============================================================
-- CHAT HISTORIES
-- ============================================================
create policy "chat_select" on public.chat_histories
  for select using (
    patient_id = public.get_my_patient_id()
    or public.get_my_role() in ('admin', 'doctor')
  );

-- Inserção via service_role (n8n) ou pelo próprio paciente
create policy "chat_insert" on public.chat_histories
  for insert with check (
    patient_id = public.get_my_patient_id()
    or public.get_my_role() = 'admin'
  );
