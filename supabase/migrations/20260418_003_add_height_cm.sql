-- MIGRATION 003 — Adiciona height_cm a patients
-- Necessário para historico/page.tsx que já consulta esta coluna

ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS height_cm DECIMAL(5,2);
