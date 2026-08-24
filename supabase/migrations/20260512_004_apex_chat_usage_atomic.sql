-- Increment atômico do contador de mensagens free-tier do Apex.
-- Evita TOCTOU: duas requests concorrentes não podem ambas ler 9 e gravar 10.
--
-- Retorna o NOVO message_count (post-increment). O caller compara com o
-- limite — se ultrapassou, rejeita a request E o counter fica incrementado
-- (efeito: rate limit fica strict, evitando burst).

create or replace function apex_chat_usage_increment(
  p_doctor_id uuid,
  p_date date
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_new_count int;
begin
  insert into apex_chat_usage (doctor_id, date, message_count)
  values (p_doctor_id, p_date, 1)
  on conflict (doctor_id, date) do update
    set message_count = apex_chat_usage.message_count + 1
  returning message_count into v_new_count;

  return v_new_count;
end;
$$;

grant execute on function apex_chat_usage_increment to authenticated, service_role;

comment on function apex_chat_usage_increment is
  'Increment atômico do contador free-tier (evita TOCTOU). Retorna message_count pós-incremento.';
