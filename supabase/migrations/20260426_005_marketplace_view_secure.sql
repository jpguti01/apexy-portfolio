-- 20260426_005_marketplace_view_secure.sql
-- Substitui policies amplas em profiles/doctor_settings por uma view
-- que expoe apenas as colunas necessarias para a vitrine publica.
-- Motivo: RLS no Postgres e row-level (nao column-level), entao a policy
-- anterior expunha telefone, preferencias de notificacao e horario de
-- silencio para qualquer anonimo.

-- 1. Remove policies amplas adicionadas em 20260426_004
drop policy if exists "marketplace_profiles_public_read"      on public.profiles;
drop policy if exists "marketplace_doctor_settings_public_read" on public.doctor_settings;

-- 2. View publica com apenas as colunas seguras para o marketplace.
--    SECURITY DEFINER (default em views) faz o filtro is_listed acontecer
--    no nivel da view, sem precisar de policy nas tabelas subjacentes
--    para profiles/doctor_settings.
create or replace view public.doctors_marketplace as
select
  d.id,
  d.specialty,
  d.public_slug,
  d.public_city,
  d.public_consultation_mode,
  p.name        as profile_name,
  p.avatar_url  as profile_avatar_url,
  ds.bio                       as settings_bio,
  ds.formation                 as settings_formation,
  ds.photo_url                 as settings_photo_url,
  ds.price_primeira_consulta   as settings_price_primeira_consulta
from public.doctors d
join public.profiles p on p.id = d.profile_id
left join public.doctor_settings ds on ds.doctor_id = d.id
where d.is_listed_in_marketplace = true
  and d.public_slug is not null;

grant select on public.doctors_marketplace to anon, authenticated;

-- 3. Reforco de invariante: slug publico armazenado sempre em lowercase.
--    O codigo (slugify) ja lowercase, esse check fecha a porta para
--    inserts diretos via SQL/admin que poderiam gerar duplicatas
--    case-insensitive.
alter table public.doctors
  add constraint doctors_public_slug_lowercase_chk
  check (public_slug is null or public_slug = lower(public_slug));
