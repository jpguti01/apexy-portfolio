-- First-party mobile health sync
-- Allows the Apexy native app to persist HealthKit / Health Connect records
-- in the same canonical imported-data tables used by Apexy Connect, without
-- pretending the first-party mobile app is an external OAuth client.

alter table public.connect_biometric_records
  alter column app_id drop not null;

alter table public.connect_sleep_records
  alter column app_id drop not null;

create unique index if not exists connect_biometric_records_mobile_unique
  on public.connect_biometric_records(patient_id, metric, external_id)
  where app_id is null and external_id is not null;

create unique index if not exists connect_sleep_records_mobile_unique
  on public.connect_sleep_records(patient_id, external_id)
  where app_id is null and external_id is not null;

create index if not exists connect_biometric_records_mobile_patient_idx
  on public.connect_biometric_records(patient_id, recorded_at desc)
  where app_id is null;

create index if not exists connect_sleep_records_mobile_patient_idx
  on public.connect_sleep_records(patient_id, sleep_end desc)
  where app_id is null;

comment on column public.connect_biometric_records.app_id is
  'External Apexy Connect app id. NULL means first-party Apexy mobile HealthKit/Health Connect sync.';

comment on column public.connect_sleep_records.app_id is
  'External Apexy Connect app id. NULL means first-party Apexy mobile HealthKit/Health Connect sync.';
