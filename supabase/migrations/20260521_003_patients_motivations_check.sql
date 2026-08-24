-- Apex — Onboarding MFP-inspired (followup to 002)
-- Defense-in-depth: caps patients.motivations at 3 entries at DB level.
-- Prevents bypass via direct Supabase client calls that skip /api/onboarding/step validation.

alter table patients
  add constraint patients_motivations_max_3
  check (array_length(motivations, 1) is null or array_length(motivations, 1) <= 3);

comment on constraint patients_motivations_max_3 on patients is
  'Defense-in-depth: caps motivations at 3 even if API validation is bypassed via direct Supabase client.';
