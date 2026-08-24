-- Memória de longo prazo do agente Apex, por paciente.
--
-- O agente hoje só vê o paciente "naquele instante" — composição mais recente,
-- planos ativos, anamnese atual. Não lembra de preferências mapeadas em sessões
-- passadas, contraindicações que o doctor já mencionou, ou recomendações que já
-- foram dadas e funcionaram ou não.
--
-- Esta tabela é a memória persistente cross-conversa. Toda entrada é criada
-- com aprovação explícita do doctor (gate=approval) ou via doctor_manual no UI.
-- O Apex consulta no início de cada conversa Patient mode + sob demanda via
-- tool consultar_memoria.
--
-- Kinds:
--  · preferencia          → "prefere treino curto manhã antes de trabalho"
--  · contraindicacao      → "alérgico a frutos do mar — confirmado em hemólise pós-camarão 2024"
--  · recomendacao_passada → "iniciamos protocolo low-FODMAP em jan/2026 — respondeu bem"
--  · observacao_clinica   → "padrão de procrastinação em mudanças graduais — funciona melhor com objetivos curtos"
--  · meta_paciente        → "objetivo de longo prazo: correr Pan no 21k até dez/2026"
--
-- Importance 1-5: pra ordenar quando o agente precisa recuperar e tem janela limitada.

create table if not exists apex_patient_memory (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id) on delete cascade,
  doctor_id uuid not null references doctors(id) on delete cascade,
  kind text not null check (kind in (
    'preferencia',
    'contraindicacao',
    'recomendacao_passada',
    'observacao_clinica',
    'meta_paciente'
  )),
  content text not null check (length(content) between 8 and 1000),
  tags text[] not null default '{}',
  importance smallint not null default 3 check (importance between 1 and 5),
  source_message text,           -- snippet original que motivou (pra auditoria)
  created_by text not null check (created_by in ('apex', 'doctor_manual')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz,        -- null = permanente
  archived_at timestamptz        -- soft delete; não confunde LLM com memórias contraditórias
);

create index if not exists apex_patient_memory_patient_idx
  on apex_patient_memory (patient_id, archived_at, importance desc, created_at desc)
  where archived_at is null;

create index if not exists apex_patient_memory_doctor_idx
  on apex_patient_memory (doctor_id, created_at desc)
  where archived_at is null;

-- ─── RLS ────────────────────────────────────────────────────────────────────
alter table apex_patient_memory enable row level security;

create policy "memory_owner_select"
  on apex_patient_memory
  for select
  to authenticated
  using (
    doctor_id in (
      select d.id
      from doctors d
      join profiles p on p.id = d.profile_id
      where p.user_id = (select auth.uid())
    )
    or
    exists (
      select 1 from profiles
      where profiles.user_id = (select auth.uid())
        and profiles.role = 'admin'
    )
  );

create policy "memory_owner_insert"
  on apex_patient_memory
  for insert
  to authenticated
  with check (
    doctor_id in (
      select d.id
      from doctors d
      join profiles p on p.id = d.profile_id
      where p.user_id = (select auth.uid())
    )
  );

create policy "memory_owner_update"
  on apex_patient_memory
  for update
  to authenticated
  using (
    doctor_id in (
      select d.id
      from doctors d
      join profiles p on p.id = d.profile_id
      where p.user_id = (select auth.uid())
    )
  );

create policy "memory_owner_delete"
  on apex_patient_memory
  for delete
  to authenticated
  using (
    doctor_id in (
      select d.id
      from doctors d
      join profiles p on p.id = d.profile_id
      where p.user_id = (select auth.uid())
    )
  );

-- updated_at trigger
create or replace function apex_patient_memory_set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists apex_patient_memory_updated_at on apex_patient_memory;
create trigger apex_patient_memory_updated_at
  before update on apex_patient_memory
  for each row execute function apex_patient_memory_set_updated_at();

comment on table apex_patient_memory is
  'Memória persistente do agente Apex, por paciente. Cross-conversa, com gate de aprovação do doctor.';
