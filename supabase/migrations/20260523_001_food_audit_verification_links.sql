-- ============================================================================
-- food_audit_suggestions: adiciona verification_links
-- ============================================================================
-- Links pra admin abrir e validar manualmente a sugestão nas fontes oficiais
-- brasileiras (TBCA USP, IBGE POF 2008-2009, ANVISA, Open Food Facts, USDA).
--
-- Gerado pelo lib/food-auditor/verification-links.ts no momento da criação da
-- sugestão. Não é populado pelo LLM (URLs determinísticas a partir do
-- nome/marca/barcode do alimento).
-- ============================================================================

ALTER TABLE public.food_audit_suggestions
  ADD COLUMN IF NOT EXISTS verification_links jsonb;

COMMENT ON COLUMN public.food_audit_suggestions.verification_links IS
  'Array de {label, url, kind, description} pra admin abrir e validar manualmente na fonte (TBCA, IBGE POF, ANVISA, OFF, USDA).';
