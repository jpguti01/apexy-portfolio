-- Bucket público para fotos e capas de profissionais.
-- Path convention: <doctor_id>/<photo|cover>-<timestamp>.<ext>

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('doctor-photos', 'doctor-photos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "doctor_photos_public_read" on storage.objects;
create policy "doctor_photos_public_read"
  on storage.objects for select
  using (bucket_id = 'doctor-photos');

drop policy if exists "doctor_photos_owner_write" on storage.objects;
create policy "doctor_photos_owner_write"
  on storage.objects for insert
  with check (
    bucket_id = 'doctor-photos' and (
      exists (
        select 1 from public.doctors d
        join public.profiles p on p.id = d.profile_id
        where p.user_id = auth.uid() and d.id::text = split_part(name, '/', 1)
      ) or get_my_role() = 'admin'
    )
  );

drop policy if exists "doctor_photos_owner_update" on storage.objects;
create policy "doctor_photos_owner_update"
  on storage.objects for update
  using (
    bucket_id = 'doctor-photos' and (
      exists (
        select 1 from public.doctors d
        join public.profiles p on p.id = d.profile_id
        where p.user_id = auth.uid() and d.id::text = split_part(name, '/', 1)
      ) or get_my_role() = 'admin'
    )
  );

drop policy if exists "doctor_photos_owner_delete" on storage.objects;
create policy "doctor_photos_owner_delete"
  on storage.objects for delete
  using (
    bucket_id = 'doctor-photos' and (
      exists (
        select 1 from public.doctors d
        join public.profiles p on p.id = d.profile_id
        where p.user_id = auth.uid() and d.id::text = split_part(name, '/', 1)
      ) or get_my_role() = 'admin'
    )
  );
