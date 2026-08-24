-- email_preferences: opt-in/out de marketing por usuário
-- Auth e transacional não usam (LGPD Art. 11º isenta)
create table if not exists email_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  marketing_opted_in boolean not null default true,
  marketing_opted_out_at timestamptz,
  unsubscribe_token text unique not null
    default encode(gen_random_bytes(24), 'base64'),
  updated_at timestamptz not null default now()
);

create index if not exists email_prefs_token_idx
  on email_preferences (unsubscribe_token);

alter table email_preferences enable row level security;

drop policy if exists email_prefs_self on email_preferences;
create policy email_prefs_self on email_preferences
  for all using (user_id = auth.uid());

drop policy if exists email_prefs_admin_select on email_preferences;
create policy email_prefs_admin_select on email_preferences
  for select using (
    exists (
      select 1 from profiles
      where profiles.user_id = auth.uid() and profiles.role = 'admin'
    )
  );

-- Trigger pra atualizar updated_at
create or replace function email_preferences_touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists email_preferences_touch on email_preferences;
create trigger email_preferences_touch
  before update on email_preferences
  for each row execute function email_preferences_touch_updated_at();
