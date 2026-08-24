-- ============================================================
-- MIGRATION 005a — Fixes for catalog base (Fase 1)
-- Follow-up to 20260422_005: address code review findings.
-- ============================================================

-- I1: creator_id ON DELETE CASCADE → SET NULL (alinha com workout_plans.created_by).
ALTER TABLE public.content_items
  DROP CONSTRAINT IF EXISTS content_items_creator_id_fkey;

ALTER TABLE public.content_items
  ALTER COLUMN creator_id DROP NOT NULL;

ALTER TABLE public.content_items
  ADD CONSTRAINT content_items_creator_id_fkey
  FOREIGN KEY (creator_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- I2: content_tags.kind_scope restrito aos valores válidos de content_items.kind.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'content_tags_kind_scope_valid'
  ) THEN
    ALTER TABLE public.content_tags
      ADD CONSTRAINT content_tags_kind_scope_valid
      CHECK (kind_scope <@ ARRAY['recipe','workout','lesson','short']::TEXT[]);
  END IF;
END $$;

-- I3: índice reverso em content_item_tags(tag_id).
CREATE INDEX IF NOT EXISTS idx_content_item_tags_tag
  ON public.content_item_tags(tag_id);
