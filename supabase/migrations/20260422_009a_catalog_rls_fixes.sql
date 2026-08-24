-- ============================================================
-- MIGRATION 009a — Security fixes for catalog RLS
-- Follow-up to 20260422_009: address security review findings
-- (4 Critical + 4 Important). Item I5 (doctor scoping) deferred.
-- ============================================================

-- ------------------------------------------------------------
-- C1: feature_flags.overrides_profile_ids vazava PII para anon.
-- Mantemos leitura pública dos campos de gating, bloqueando a coluna
-- sensível por column-level GRANT.
-- ------------------------------------------------------------
REVOKE SELECT ON public.feature_flags FROM anon, authenticated;
GRANT SELECT (key, enabled_globally, rollout_pct, updated_at)
  ON public.feature_flags TO anon, authenticated;

-- ------------------------------------------------------------
-- C2: interactions_select_aggregates abria o grafo social inteiro
-- para qualquer authenticated. Substituído por VIEW de contagens.
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "interactions_select_aggregates" ON public.content_interactions;

CREATE OR REPLACE VIEW public.content_interaction_counts AS
  SELECT content_id, kind, count(*)::bigint AS n
    FROM public.content_interactions
   WHERE kind <> 'report'
   GROUP BY content_id, kind;

GRANT SELECT ON public.content_interaction_counts TO anon, authenticated;

-- ------------------------------------------------------------
-- C3: utility_select_own_or_aggregate USING (true) vazava votos
-- individuais. Restringe a SELECT próprio; agregados via VIEW.
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "utility_select_own_or_aggregate" ON public.content_utility_responses;

CREATE POLICY "utility_select_own"
  ON public.content_utility_responses FOR SELECT TO authenticated
  USING (user_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()));

CREATE OR REPLACE VIEW public.content_utility_counts AS
  SELECT content_id, response, count(*)::bigint AS n
    FROM public.content_utility_responses
   GROUP BY content_id, response;

GRANT SELECT ON public.content_utility_counts TO anon, authenticated;

-- ------------------------------------------------------------
-- C4: content_items_update_own sem WITH CHECK permitia reatribuição
-- de creator_id (impersonation).
-- ------------------------------------------------------------
ALTER POLICY "content_items_update_own" ON public.content_items
  USING (
    creator_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
  )
  WITH CHECK (
    creator_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
  );

-- ------------------------------------------------------------
-- I1: content_items_delete_own — criador pode remover própria peça.
-- ------------------------------------------------------------
CREATE POLICY "content_items_delete_own"
  ON public.content_items FOR DELETE TO authenticated
  USING (
    creator_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
  );

-- ------------------------------------------------------------
-- I2: utility responses editáveis/deletáveis pelo próprio autor.
-- ------------------------------------------------------------
CREATE POLICY "utility_update_own"
  ON public.content_utility_responses FOR UPDATE TO authenticated
  USING (user_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()))
  WITH CHECK (user_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()));

CREATE POLICY "utility_delete_own"
  ON public.content_utility_responses FOR DELETE TO authenticated
  USING (user_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()));

-- ------------------------------------------------------------
-- I3: daily_checkin_additions_update_own — edição de notes/macros/title
-- (alinha com updated_at trigger introduzida em 008a).
-- ------------------------------------------------------------
CREATE POLICY "dca_update_own"
  ON public.daily_checkin_additions FOR UPDATE TO authenticated
  USING (
    patient_id IN (
      SELECT p.id FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  )
  WITH CHECK (
    patient_id IN (
      SELECT p.id FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

-- ------------------------------------------------------------
-- I4: creator_profiles — delete próprio + admin read (moderação).
-- Cascade via profiles já existe; policy explícita documenta o path.
-- ------------------------------------------------------------
CREATE POLICY "creator_profiles_delete_own"
  ON public.creator_profiles FOR DELETE TO authenticated
  USING (profile_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()));

CREATE POLICY "creator_profiles_admin_read"
  ON public.creator_profiles FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin'));
