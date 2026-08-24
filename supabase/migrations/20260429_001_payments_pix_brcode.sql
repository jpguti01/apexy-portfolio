-- 20260429_001_payments_pix_brcode.sql
-- Adiciona BR Code (PIX copia-e-cola) e QR base64 nas cobranças.
-- AbacatePay Transparente NÃO retorna URL hospedada — precisamos
-- renderizar o QR/copia-e-cola na nossa própria página /pagar/[id].

alter table public.payments add column pix_brcode text;
alter table public.payments add column pix_brcode_base64 text;
