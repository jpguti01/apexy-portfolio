-- 20260429_005_doctor_reviews.sql
-- Fase 2: reviews dos pacientes pra médicos.
-- Auto-publica com filtros server-side (CPF/email/profanity).
-- Edit window de 30 dias enforced via RLS time-check.

create table public.doctor_reviews (
  id              uuid primary key default uuid_generate_v4(),
  doctor_id       uuid not null references public.doctors(id) on delete cascade,
  patient_id      uuid not null references public.patients(id) on delete cascade,
  appointment_id  uuid not null references public.appointments(id) on delete cascade,
  stars           integer not null check (stars between 1 and 5),
  comment         text check (comment is null or char_length(comment) <= 1000),
  display_name    text not null,
  status          text not null default 'published'
                  check (status in ('published','reported','hidden')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (appointment_id)
);

create index doctor_reviews_doctor_published_idx
  on public.doctor_reviews (doctor_id, created_at desc)
  where status = 'published';

create table public.doctor_review_reports (
  id            uuid primary key default uuid_generate_v4(),
  review_id     uuid not null references public.doctor_reviews(id) on delete cascade,
  reporter_user_id uuid not null references auth.users(id) on delete cascade,
  reason        text not null check (char_length(reason) between 10 and 500),
  status        text not null default 'pending'
                check (status in ('pending','dismissed','accepted')),
  created_at    timestamptz not null default now(),
  resolved_at   timestamptz,
  resolved_by   uuid references auth.users(id) on delete set null,
  unique (review_id, reporter_user_id)
);

alter table public.doctor_reviews enable row level security;
alter table public.doctor_review_reports enable row level security;

create policy doctor_reviews_read_published on public.doctor_reviews
  for select using (status = 'published');

create policy doctor_reviews_read_own on public.doctor_reviews
  for select using (
    exists (select 1 from public.patients pa
            join public.profiles pr on pr.id = pa.profile_id
            where pa.id = doctor_reviews.patient_id and pr.user_id = auth.uid())
  );

create policy doctor_reviews_insert on public.doctor_reviews
  for insert with check (
    exists (select 1 from public.appointments a
            join public.patients pa on pa.id = a.patient_id
            join public.profiles pr on pr.id = pa.profile_id
            where a.id = doctor_reviews.appointment_id
              and pr.user_id = auth.uid()
              and a.status = 'confirmed')
  );

create policy doctor_reviews_update_own on public.doctor_reviews
  for update using (
    exists (select 1 from public.patients pa
            join public.profiles pr on pr.id = pa.profile_id
            where pa.id = doctor_reviews.patient_id and pr.user_id = auth.uid())
    and created_at > now() - interval '30 days'
  );

create policy doctor_reviews_delete_own on public.doctor_reviews
  for delete using (
    exists (select 1 from public.patients pa
            join public.profiles pr on pr.id = pa.profile_id
            where pa.id = doctor_reviews.patient_id and pr.user_id = auth.uid())
    and created_at > now() - interval '30 days'
  );

create policy doctor_review_reports_insert on public.doctor_review_reports
  for insert with check (auth.uid() = reporter_user_id);

create policy doctor_review_reports_read on public.doctor_review_reports
  for select using (get_my_role() = 'admin');
