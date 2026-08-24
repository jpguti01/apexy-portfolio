-- Wearables provider origins expansion
-- Keeps daily_checkins.source as the coarse ingestion channel while allowing
-- data_origin/imported_from_wearable to identify the real device ecosystem.

alter table public.daily_checkins
  drop constraint if exists daily_checkins_data_origin_check;

alter table public.daily_checkins
  add constraint daily_checkins_data_origin_check
  check (
    data_origin is null
    or data_origin in (
      'apple_health',
      'health_connect',
      'samsung_health',
      'google_fit',
      'garmin',
      'oura',
      'whoop',
      'withings',
      'fitbit',
      'polar',
      'strava',
      'wahoo',
      'ultrahuman',
      'cronometer',
      'dexcom',
      'freestyle_libre',
      'abbott_libreview',
      'eight_sleep',
      'omron',
      'peloton',
      'zwift',
      'beurer',
      'hammerhead',
      'kardia',
      'suunto',
      'xiaomi',
      'wearable'
    )
  ) not valid;

alter table public.daily_checkins
  validate constraint daily_checkins_data_origin_check;

alter table public.workout_completions
  drop constraint if exists workout_completions_imported_from_wearable_check;

alter table public.workout_completions
  add constraint workout_completions_imported_from_wearable_check
  check (
    imported_from_wearable is null
    or imported_from_wearable in (
      'apple_health',
      'health_connect',
      'samsung_health',
      'google_fit',
      'garmin',
      'fitbit',
      'polar',
      'whoop',
      'oura',
      'withings',
      'strava',
      'wahoo',
      'ultrahuman',
      'peloton',
      'zwift',
      'hammerhead',
      'suunto'
    )
  ) not valid;

alter table public.workout_completions
  validate constraint workout_completions_imported_from_wearable_check;
