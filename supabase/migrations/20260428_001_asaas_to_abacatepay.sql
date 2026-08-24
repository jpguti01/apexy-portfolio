-- 20260428_001_asaas_to_abacatepay.sql
-- Migração de Asaas para AbacatePay:
-- 1) Renomeia colunas em payments
-- 2) Adiciona CPF em profiles (nullable, único parcial)

alter table public.payments rename column asaas_id to abacatepay_id;
alter table public.payments rename column asaas_link to abacatepay_link;

alter table public.profiles add column cpf text;

create unique index profiles_cpf_unique on public.profiles (cpf) where cpf is not null;

alter table public.profiles add constraint profiles_cpf_format
  check (cpf is null or cpf ~ '^[0-9]{11}$');
