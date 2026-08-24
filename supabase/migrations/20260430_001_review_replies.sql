-- 20260430_001_review_replies.sql
-- Fase 3A: reply do médico nas reviews + triggers de proteção.

alter table public.doctor_reviews add column reply_text text
  check (reply_text is null or char_length(reply_text) <= 1000);
alter table public.doctor_reviews add column reply_created_at timestamptz;
alter table public.doctor_reviews add column reply_updated_at timestamptz;

-- Trigger: mantém reply_created_at e reply_updated_at sincronizados.
create or replace function public.touch_review_reply_updated_at()
returns trigger language plpgsql as $$
begin
  if new.reply_text is distinct from old.reply_text then
    new.reply_updated_at := now();
    if old.reply_text is null and new.reply_text is not null then
      new.reply_created_at := now();
    end if;
    if new.reply_text is null then
      new.reply_created_at := null;
      new.reply_updated_at := null;
    end if;
  end if;
  return new;
end $$;

create trigger doctor_reviews_reply_touch_trg
  before update on public.doctor_reviews
  for each row execute function public.touch_review_reply_updated_at();

-- Policy: médico dono pode atualizar reply_text dentro de 7 dias da criação inicial.
create policy doctor_reviews_reply_by_doctor on public.doctor_reviews
  for update using (
    exists (select 1 from public.doctors d
            join public.profiles p on p.id = d.profile_id
            where d.id = doctor_reviews.doctor_id and p.user_id = auth.uid())
    and (
      doctor_reviews.reply_created_at is null
      or doctor_reviews.reply_created_at > now() - interval '7 days'
    )
  );

-- Trigger: bloqueia médico de editar campos do paciente, e paciente de editar reply.
create or replace function public.protect_review_patient_fields()
returns trigger language plpgsql as $$
declare
  is_doctor boolean;
  is_patient boolean;
begin
  is_doctor := exists (select 1 from public.doctors d
                        join public.profiles p on p.id = d.profile_id
                        where d.id = new.doctor_id and p.user_id = auth.uid());
  is_patient := exists (select 1 from public.patients pa
                         join public.profiles pr on pr.id = pa.profile_id
                         where pa.id = new.patient_id and pr.user_id = auth.uid());

  if is_doctor and not is_patient then
    if new.stars is distinct from old.stars
       or new.comment is distinct from old.comment
       or new.display_name is distinct from old.display_name then
      raise exception 'doctor_cannot_modify_patient_fields' using errcode = '42501';
    end if;
  end if;

  if is_patient and not is_doctor then
    if new.reply_text is distinct from old.reply_text then
      raise exception 'patient_cannot_modify_reply' using errcode = '42501';
    end if;
  end if;

  return new;
end $$;

create trigger doctor_reviews_protect_fields_trg
  before update on public.doctor_reviews
  for each row execute function public.protect_review_patient_fields();
