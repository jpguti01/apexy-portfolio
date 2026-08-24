-- ============================================================
-- MIGRATION 006a — Fix cascade chain for content_utility_responses
-- Follow-up to 20260422_006: address code review finding I1.
-- ============================================================

-- I1: add_to_plan_interaction_id sem ON DELETE causava violação quando
-- user_id/content_id cascateavam. SET NULL preserva a resposta de utilidade
-- mesmo se a interação "add_to_plan" original for removida isoladamente.
ALTER TABLE public.content_utility_responses
  DROP CONSTRAINT IF EXISTS content_utility_responses_add_to_plan_interaction_id_fkey;

ALTER TABLE public.content_utility_responses
  ADD CONSTRAINT content_utility_responses_add_to_plan_interaction_id_fkey
  FOREIGN KEY (add_to_plan_interaction_id)
  REFERENCES public.content_interactions(id)
  ON DELETE SET NULL;
