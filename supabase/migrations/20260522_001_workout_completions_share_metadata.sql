-- 20260522_001_workout_completions_share_metadata.sql
-- Adiciona campos de HR (via Junction wearables) e flag de import passivo
-- pro sistema de share card Strava-for-Gym (spec 2026-05-22).

alter table public.workout_completions
  add column if not exists hr_avg_bpm int,
  add column if not exists hr_max_bpm int,
  add column if not exists z4_minutes int,
  add column if not exists imported_from_wearable text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'workout_completions_imported_from_wearable_check'
  ) then
    alter table public.workout_completions
      add constraint workout_completions_imported_from_wearable_check
      check (
        imported_from_wearable is null
        or imported_from_wearable in ('apple_health', 'garmin', 'fitbit', 'polar', 'whoop')
      );
  end if;
end $$;

create index if not exists workout_completions_imported_idx
  on public.workout_completions (patient_id, imported_from_wearable)
  where imported_from_wearable is not null;

comment on column public.workout_completions.hr_avg_bpm is
  'Média de HR durante started_at..completed_at (Junction). Null se sem wearable.';
comment on column public.workout_completions.hr_max_bpm is
  'HR máximo no intervalo (Junction). Null se sem wearable.';
comment on column public.workout_completions.z4_minutes is
  'Minutos em zona 4+ (HR > 0.85 × (220-age)). Null se sem wearable.';
comment on column public.workout_completions.imported_from_wearable is
  'Origem se importado por webhook Junction. Null = origem in-app (/executar).';
