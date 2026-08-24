-- 20260521_001_payments_boleto.sql
-- Adiciona suporte a boleto bancário em payments.
--
-- Contexto: AbacatePay v2 expõe boleto no MESMO endpoint /transparents/create
-- mudando só `method: "BOLETO"`. Boleto vence em N dias (default da AbacatePay,
-- server-side, não configurável via API). Pós-vencimento, juros (1%/mês) e
-- multa (2%) são calculados pela própria AbacatePay quando configurados.
--
-- Escopo deste sistema:
-- - Doctor Pro/Master subscription (/preferencias/plano)
-- - Patient Pro/Master subscription (/billing/upgrade)
-- - Marketplace bundles (multi-sessão pré-pagas)
-- Boleto NÃO é oferecido em consulta avulsa (compensação 1-3 dias úteis quebra UX).
--
-- Status flow boleto:
--   PENDING (criado, aguardando pagamento)
--   → PAID (pago, side effects via webhook iguais ao PIX)
--   → EXPIRED (vencimento + grace period, não mais pagável)
--   → CANCELLED (manual/refund/dispute)

-- 1) Adiciona 'expired' ao check constraint de payments.status.
--    'overdue' já existia (legado do Asaas), mantemos por compat.
alter table public.payments drop constraint if exists payments_status_check;
alter table public.payments add constraint payments_status_check
  check (status in ('pending', 'paid', 'overdue', 'cancelled', 'expired'));

-- 2) payment_method discrimina pix vs boleto.
--    Default 'pix' garante backfill silencioso de todas as rows existentes.
alter table public.payments
  add column if not exists payment_method text not null default 'pix'
    check (payment_method in ('pix', 'boleto'));

-- Backfill explícito (caso a default não tenha pego em alguma row antiga
-- por DDL race condition). Idempotente.
update public.payments set payment_method = 'pix' where payment_method is null;

-- 3) Colunas específicas do boleto. Todas nullable porque PIX não usa.
--    - boleto_url:       URL pública pro PDF (download/print pelo paciente)
--    - boleto_barcode:   linha digitável (47 dígitos formatados, copia-e-cola
--                        em app bancário). Campo `barCode` na response AbacatePay.
--    - boleto_due_date:  vencimento (`expiresAt` na response). Pós isso, juros aplicam.
--    - late_fees_amount: total de juros+multa cobrados (preenchido no webhook
--                        quando o pago final > amount original).
alter table public.payments
  add column if not exists boleto_url text,
  add column if not exists boleto_barcode text,
  add column if not exists boleto_due_date timestamptz,
  add column if not exists late_fees_amount numeric(10,2) not null default 0;

-- 4) Índice pra queries de cobranças vencidas (cron de notificação,
--    relatórios admin). Só indexa boletos pendentes/vencidos — PIX e
--    boletos já pagos ficam de fora pra economizar espaço.
create index if not exists idx_payments_boleto_due
  on public.payments (boleto_due_date)
  where payment_method = 'boleto' and status in ('pending', 'overdue');

-- 5) Comentários documentação inline.
comment on column public.payments.payment_method is
  'pix | boleto — método escolhido pelo pagador no checkout';
comment on column public.payments.boleto_url is
  'URL pública pro PDF do boleto (AbacatePay response.data.url)';
comment on column public.payments.boleto_barcode is
  'Linha digitável (47 dígitos) — AbacatePay response.data.barCode';
comment on column public.payments.boleto_due_date is
  'Vencimento do boleto (expiresAt). Pós: juros 1%/mês + multa 2% aplicáveis.';
comment on column public.payments.late_fees_amount is
  'Total de juros+multa cobrados pelo banco quando pago após vencimento';
