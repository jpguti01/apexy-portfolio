-- Medical workspace v2: signed encounters, audit trail and document metadata.
-- The AI/assistant can prepare a packet, but only a physician can sign it.

create table if not exists public.medical_encounters (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  doctor_id uuid not null references public.doctors(id) on delete restrict,
  signed_by_profile_id uuid not null references public.profiles(id) on delete restrict,
  status text not null default 'signed' check (status in ('draft', 'signed', 'voided')),
  encounter_type text not null default 'medical_workspace',
  signed_at timestamptz not null default now(),
  signature_hash text not null unique,
  signature_version text not null default 'medical-signature-v1',
  soap jsonb not null,
  alerts jsonb not null default '[]'::jsonb,
  care_plan jsonb not null default '{}'::jsonb,
  consent_snapshot jsonb not null default '{}'::jsonb,
  reviewed_sections text[] not null default '{}',
  free_note text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists medical_encounters_patient_signed_idx
  on public.medical_encounters(patient_id, signed_at desc);
create index if not exists medical_encounters_doctor_signed_idx
  on public.medical_encounters(doctor_id, signed_at desc);

create table if not exists public.medical_encounter_audit (
  id uuid primary key default gen_random_uuid(),
  encounter_id uuid references public.medical_encounters(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  doctor_id uuid references public.doctors(id) on delete set null,
  actor_profile_id uuid references public.profiles(id) on delete set null,
  event_type text not null check (event_type in ('prepared', 'signed', 'viewed', 'exported', 'voided')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists medical_encounter_audit_encounter_idx
  on public.medical_encounter_audit(encounter_id, created_at desc);
create index if not exists medical_encounter_audit_patient_idx
  on public.medical_encounter_audit(patient_id, created_at desc);

create table if not exists public.medical_documents (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  doctor_id uuid references public.doctors(id) on delete set null,
  encounter_id uuid references public.medical_encounters(id) on delete set null,
  uploaded_by_profile_id uuid references public.profiles(id) on delete set null,
  kind text not null default 'other'
    check (kind in ('lab_report', 'prescription', 'image', 'signed_summary', 'external_record', 'other')),
  title text not null,
  file_url text,
  storage_path text,
  mime_type text,
  source text not null default 'professional' check (source in ('professional', 'patient', 'integration')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists medical_documents_patient_idx
  on public.medical_documents(patient_id, created_at desc);
create index if not exists medical_documents_encounter_idx
  on public.medical_documents(encounter_id, created_at desc)
  where encounter_id is not null;

alter table public.medical_encounters enable row level security;
alter table public.medical_encounter_audit enable row level security;
alter table public.medical_documents enable row level security;

drop policy if exists medical_encounters_select on public.medical_encounters;
create policy medical_encounters_select on public.medical_encounters for select using (
  public.get_my_role() = 'admin'
  or patient_id = public.get_my_patient_id()
  or doctor_id = public.get_my_doctor_id()
);

drop policy if exists medical_encounters_insert on public.medical_encounters;
create policy medical_encounters_insert on public.medical_encounters for insert with check (
  public.get_my_role() = 'admin'
  or (
    doctor_id = public.get_my_doctor_id()
    and signed_by_profile_id in (select id from public.profiles where user_id = auth.uid())
    and patient_id in (
      select id from public.patients where assigned_doctor_id = public.get_my_doctor_id()
    )
  )
);

drop policy if exists medical_encounter_audit_select on public.medical_encounter_audit;
create policy medical_encounter_audit_select on public.medical_encounter_audit for select using (
  public.get_my_role() = 'admin'
  or patient_id = public.get_my_patient_id()
  or doctor_id = public.get_my_doctor_id()
);

drop policy if exists medical_encounter_audit_insert on public.medical_encounter_audit;
create policy medical_encounter_audit_insert on public.medical_encounter_audit for insert with check (
  public.get_my_role() = 'admin'
  or (
    actor_profile_id in (select id from public.profiles where user_id = auth.uid())
    and (
      doctor_id = public.get_my_doctor_id()
      or patient_id = public.get_my_patient_id()
    )
  )
);

drop policy if exists medical_documents_select on public.medical_documents;
create policy medical_documents_select on public.medical_documents for select using (
  public.get_my_role() = 'admin'
  or patient_id = public.get_my_patient_id()
  or doctor_id = public.get_my_doctor_id()
);

drop policy if exists medical_documents_insert on public.medical_documents;
create policy medical_documents_insert on public.medical_documents for insert with check (
  public.get_my_role() = 'admin'
  or (
    uploaded_by_profile_id in (select id from public.profiles where user_id = auth.uid())
    and (
      doctor_id = public.get_my_doctor_id()
      or patient_id = public.get_my_patient_id()
    )
  )
);

grant select, insert on public.medical_encounters to authenticated;
grant select, insert on public.medical_encounter_audit to authenticated;
grant select, insert on public.medical_documents to authenticated;
revoke update, delete on public.medical_encounters from authenticated;
revoke update, delete on public.medical_encounter_audit from authenticated;
revoke update, delete on public.medical_documents from authenticated;

comment on table public.medical_encounters is
  'Signed clinical encounter packets. Append-only by default; AI output must be reviewed before insertion.';
comment on column public.medical_encounters.signature_hash is
  'SHA-256 hash over the signed clinical packet, excluding the password and transient UI state.';
comment on table public.medical_encounter_audit is
  'Append-only audit trail for medical encounter preparation, signature and export events.';
comment on table public.medical_documents is
  'Metadata for clinical files linked to a patient or signed encounter; storage policy lives in the bucket layer.';
