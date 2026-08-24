-- Apex — Onboarding MFP-inspired (spec 2026-05-21)
-- Adds motivations array to patients table (multi-select up to 3 captured at onboarding step 12).
-- Used downstream by /hoje feed personalization, marketplace specialist matching,
-- Apex IA context, achievements unlocks, and email D+1 copy.

alter table patients
  add column if not exists motivations text[] not null default '{}';

comment on column patients.motivations is
  'Up to 3 secondary motivations chosen at onboarding step 12. Slugs defined in src/lib/onboarding/motivations.ts (fat_loss, muscle_gain, maintain_weight, reduce_stress, better_sleep, sports_performance, injury_recovery, adopt_healthy_diet, womens_health, mental_health).';

-- GIN index for array containment queries (e.g. "find specialists matching motivation X")
create index if not exists idx_patients_motivations
  on patients using gin (motivations);
