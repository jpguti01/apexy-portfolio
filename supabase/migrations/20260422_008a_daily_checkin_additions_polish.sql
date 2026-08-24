-- ============================================================
-- MIGRATION 008a — Polish for daily_checkin_additions
-- Follow-up to 20260422_008: doc comment + updated_at trigger.
-- ============================================================

-- M2: COMMENT diferencia o "source" desta tabela do daily_checkins.source.
COMMENT ON COLUMN public.daily_checkin_additions.source IS
  'Origem do conteúdo da adição (NÃO o canal de entrada, que fica em daily_checkins.source). Valores: manual | community_catalog | nutri_whatsapp.';

-- M3: updated_at permite audit de edições de notes/macros/title.
ALTER TABLE public.daily_checkin_additions
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

DROP TRIGGER IF EXISTS trg_daily_checkin_additions_touch ON public.daily_checkin_additions;
CREATE TRIGGER trg_daily_checkin_additions_touch
  BEFORE UPDATE ON public.daily_checkin_additions
  FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();
