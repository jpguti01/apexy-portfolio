-- 20260429_002_doctor_rich_profile.sql
-- Fase 1 do perfil profissional rico:
-- 1) Novos campos em doctor_settings (tagline, anos exp, capa, instagram)
-- 2) Tabela specialty_tags (curadas)
-- 3) Junction doctor_tags com trigger de cap 5
-- 4) Tabela doctor_profile_views (tracking, consumido na Fase 2)
-- 5) View doctors_marketplace refatorada (inclui novos campos + tags JSON)

alter table public.doctor_settings add column cover_image_url text;
alter table public.doctor_settings add column years_experience integer
  check (years_experience is null or (years_experience >= 0 and years_experience <= 60));
alter table public.doctor_settings add column tagline text
  check (tagline is null or char_length(tagline) <= 80);
alter table public.doctor_settings add column instagram_handle text
  check (instagram_handle is null or instagram_handle ~ '^[a-zA-Z0-9._]{1,30}$');

create table public.specialty_tags (
  id uuid primary key default uuid_generate_v4(),
  specialty text not null check (specialty in ('nutricionista','personal_trainer','medico','psicologo','fisioterapeuta')),
  slug text not null unique,
  label text not null,
  emoji text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index specialty_tags_specialty_idx on public.specialty_tags(specialty, sort_order);

create table public.doctor_tags (
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  tag_id uuid not null references public.specialty_tags(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (doctor_id, tag_id)
);

create or replace function public.enforce_doctor_tags_cap()
returns trigger language plpgsql as $$
begin
  if (select count(*) from public.doctor_tags where doctor_id = new.doctor_id) >= 5 then
    raise exception 'doctor_tags_cap_exceeded' using errcode = '23514';
  end if;
  return new;
end $$;

create trigger doctor_tags_cap_trg
  before insert on public.doctor_tags
  for each row execute function public.enforce_doctor_tags_cap();

create table public.doctor_profile_views (
  id uuid primary key default uuid_generate_v4(),
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  viewer_user_id uuid references auth.users(id) on delete set null,
  viewed_at timestamptz not null default now()
);
create index doctor_profile_views_doctor_time_idx on public.doctor_profile_views(doctor_id, viewed_at desc);

alter table public.specialty_tags enable row level security;
alter table public.doctor_tags enable row level security;
alter table public.doctor_profile_views enable row level security;

create policy specialty_tags_read on public.specialty_tags for select using (true);

create policy doctor_tags_read on public.doctor_tags for select using (true);
create policy doctor_tags_write on public.doctor_tags for all using (
  exists (
    select 1 from public.doctors d
    join public.profiles p on p.id = d.profile_id
    where d.id = doctor_tags.doctor_id and p.user_id = auth.uid()
  ) or get_my_role() = 'admin'
);

create policy doctor_profile_views_insert on public.doctor_profile_views for insert with check (true);
create policy doctor_profile_views_read on public.doctor_profile_views for select using (
  exists (
    select 1 from public.doctors d
    join public.profiles p on p.id = d.profile_id
    where d.id = doctor_profile_views.doctor_id and p.user_id = auth.uid()
  ) or get_my_role() = 'admin'
);

drop view if exists public.doctors_marketplace;
create view public.doctors_marketplace
with (security_invoker = true) as
select
  d.id, d.specialty, d.crn, d.public_slug, d.public_city, d.public_consultation_mode,
  p.name as profile_name, p.avatar_url as profile_avatar_url,
  ds.bio as settings_bio,
  ds.formation as settings_formation,
  ds.photo_url as settings_photo_url,
  ds.cover_image_url as settings_cover_image_url,
  ds.years_experience as settings_years_experience,
  ds.tagline as settings_tagline,
  ds.instagram_handle as settings_instagram_handle,
  ds.price_primeira_consulta as settings_price_primeira_consulta,
  ds.price_retorno as settings_price_retorno,
  ds.price_reagendamento as settings_price_reagendamento,
  coalesce(
    (select jsonb_agg(jsonb_build_object('slug', st.slug, 'label', st.label, 'emoji', st.emoji) order by st.sort_order)
     from public.doctor_tags dt
     join public.specialty_tags st on st.id = dt.tag_id
     where dt.doctor_id = d.id),
    '[]'::jsonb
  ) as tags
from public.doctors d
join public.profiles p on p.id = d.profile_id
left join public.doctor_settings ds on ds.doctor_id = d.id
where d.is_listed_in_marketplace = true and d.public_slug is not null;

grant select on public.doctors_marketplace to anon, authenticated;
