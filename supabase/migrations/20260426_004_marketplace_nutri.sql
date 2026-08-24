-- 20260426_004_marketplace_nutri.sql
-- Marketplace publico de nutricionistas (Fase 1)

-- Doctors: campos marketplace
alter table public.doctors
  add column if not exists public_slug              text,
  add column if not exists is_listed_in_marketplace boolean not null default false,
  add column if not exists public_city              text,
  add column if not exists public_consultation_mode text not null default 'online'
    check (public_consultation_mode in ('online', 'presencial', 'both'));

create unique index if not exists idx_doctors_public_slug
  on public.doctors (public_slug)
  where public_slug is not null;

create index if not exists idx_doctors_marketplace_specialty
  on public.doctors (specialty)
  where is_listed_in_marketplace = true;

-- Appointments: origem de aquisicao
alter table public.appointments
  add column if not exists acquisition_source text not null default 'direct'
    check (acquisition_source in ('marketplace', 'vitrine', 'direct'));

create index if not exists idx_appointments_acquisition
  on public.appointments (acquisition_source);

-- RLS publica: doctors listados
create policy "marketplace_doctors_public_read"
  on public.doctors
  for select
  to anon, authenticated
  using (is_listed_in_marketplace = true);

-- Profiles: liberar SELECT quando profile pertence a doctor listado
create policy "marketplace_profiles_public_read"
  on public.profiles
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.doctors d
      where d.profile_id = profiles.id
        and d.is_listed_in_marketplace = true
    )
  );

-- Doctor_settings: liberar SELECT quando doctor listado
create policy "marketplace_doctor_settings_public_read"
  on public.doctor_settings
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.doctors d
      where d.id = doctor_settings.doctor_id
        and d.is_listed_in_marketplace = true
    )
  );

-- Available_slots: liberar SELECT quando doctor listado, slot disponivel e futuro
create policy "marketplace_slots_public_read"
  on public.available_slots
  for select
  to anon, authenticated
  using (
    is_available = true
    and date >= current_date
    and exists (
      select 1 from public.doctors d
      where d.id = available_slots.doctor_id
        and d.is_listed_in_marketplace = true
    )
  );
