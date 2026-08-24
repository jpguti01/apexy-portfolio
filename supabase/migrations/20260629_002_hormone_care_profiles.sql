alter table public.hormone_care_profiles
  drop constraint if exists hormone_care_profiles_pathway_check;

alter table public.hormone_care_profiles
  add constraint hormone_care_profiles_pathway_check
  check (pathway in ('no_hormone_use', 'trt_prescribed', 'aas_harm_reduction'));

alter table public.hormone_care_profiles
  add column if not exists sports_context text not null default 'non_athlete';

update public.hormone_care_profiles
set sports_context = 'other_athlete'
where competitive_athlete is true
  and sports_context = 'non_athlete';

alter table public.hormone_care_profiles
  drop constraint if exists hormone_care_profiles_sports_context_check;

alter table public.hormone_care_profiles
  add constraint hormone_care_profiles_sports_context_check
  check (sports_context in (
    'bodybuilding_competitive',
    'bodybuilding_recreational',
    'other_athlete',
    'non_athlete'
  ));

comment on column public.hormone_care_profiles.sports_context is
  'Contexto esportivo declarado; nao implica indicacao, necessidade ou aprovacao de uso hormonal.';
