-- Rewards completion foundation
-- Makes PWA installation an auditable product signal for achievements.

alter table public.profiles
  add column if not exists pwa_installed_at timestamptz;

comment on column public.profiles.pwa_installed_at is
  'First known timestamp when the user installed/opened Apexy as a PWA.';
