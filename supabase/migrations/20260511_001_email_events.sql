-- email_events: log de todos eventos do Resend (delivery, bounce, complaint, etc)
create table if not exists email_events (
  id uuid primary key default gen_random_uuid(),
  resend_id text not null,
  event_type text not null
    check (event_type in (
      'sent', 'delivered', 'bounced', 'complained',
      'opened', 'clicked', 'failed', 'rejected'
    )),
  email_template text not null,
  email_category text not null
    check (email_category in ('auth', 'transactional', 'marketing')),
  to_email text not null,
  to_user_id uuid references auth.users(id) on delete set null,
  subject text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists email_events_event_type_idx
  on email_events (event_type, created_at desc);
create index if not exists email_events_user_idx
  on email_events (to_user_id, created_at desc);
create index if not exists email_events_template_idx
  on email_events (email_template, created_at desc);
create index if not exists email_events_resend_id_idx
  on email_events (resend_id);

alter table email_events enable row level security;

drop policy if exists email_events_admin_only on email_events;
create policy email_events_admin_only on email_events
  for all using (
    exists (
      select 1 from profiles
      where profiles.user_id = auth.uid() and profiles.role = 'admin'
    )
  );
