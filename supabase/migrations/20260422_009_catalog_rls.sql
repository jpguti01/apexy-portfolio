-- ============================================================
-- MIGRATION 009 — RLS do catálogo
-- ============================================================

-- 1. content_items — published é público; draft só o dono; admin total
ALTER TABLE public.content_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "content_items_select_published"
  ON public.content_items FOR SELECT
  USING (status = 'published');

CREATE POLICY "content_items_select_own_any_status"
  ON public.content_items FOR SELECT TO authenticated
  USING (
    creator_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "content_items_insert_own"
  ON public.content_items FOR INSERT TO authenticated
  WITH CHECK (
    creator_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "content_items_update_own"
  ON public.content_items FOR UPDATE TO authenticated
  USING (
    creator_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "content_items_admin_all"
  ON public.content_items FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin'));

-- 2. Subtipos — espelham visibilidade do pai
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'content_recipe_details',
    'content_recipe_ingredients',
    'content_recipe_steps',
    'content_workout_details',
    'content_workout_exercises',
    'content_item_tags'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format($p$
      CREATE POLICY "%1$s_select_if_parent_visible"
        ON public.%1$I FOR SELECT
        USING (
          content_id IN (
            SELECT id FROM public.content_items ci
            WHERE ci.status = 'published'
              OR ci.creator_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
          )
        );
    $p$, t);
    EXECUTE format($p$
      CREATE POLICY "%1$s_write_if_own_parent"
        ON public.%1$I FOR ALL TO authenticated
        USING (
          content_id IN (
            SELECT id FROM public.content_items ci
            WHERE ci.creator_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
          )
        )
        WITH CHECK (
          content_id IN (
            SELECT id FROM public.content_items ci
            WHERE ci.creator_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
          )
        );
    $p$, t);
  END LOOP;
END $$;

-- 3. content_tags — catalog read-only público
ALTER TABLE public.content_tags ENABLE ROW LEVEL SECURITY;
CREATE POLICY "content_tags_select_all" ON public.content_tags FOR SELECT USING (true);
CREATE POLICY "content_tags_admin_write"
  ON public.content_tags FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin'));

-- 4. content_interactions — authenticated only; user vê suas + aggregates públicos
ALTER TABLE public.content_interactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "interactions_select_own"
  ON public.content_interactions FOR SELECT TO authenticated
  USING (user_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()));

-- Aggregates: qualquer authenticated pode contar likes/saves/add_to_plan de um content
CREATE POLICY "interactions_select_aggregates"
  ON public.content_interactions FOR SELECT TO authenticated
  USING (kind IN ('like','save','add_to_plan','share_external','view'));

CREATE POLICY "interactions_insert_own"
  ON public.content_interactions FOR INSERT TO authenticated
  WITH CHECK (user_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()));

CREATE POLICY "interactions_delete_own"
  ON public.content_interactions FOR DELETE TO authenticated
  USING (user_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()));

-- 5. content_utility_responses — mesmo padrão
ALTER TABLE public.content_utility_responses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "utility_select_own_or_aggregate"
  ON public.content_utility_responses FOR SELECT TO authenticated USING (true);
CREATE POLICY "utility_insert_own"
  ON public.content_utility_responses FOR INSERT TO authenticated
  WITH CHECK (user_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()));

-- 6. creator_profiles — public é público; edita só dono
ALTER TABLE public.creator_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "creator_profiles_select_public"
  ON public.creator_profiles FOR SELECT USING (profile_public = true);
CREATE POLICY "creator_profiles_select_own"
  ON public.creator_profiles FOR SELECT TO authenticated
  USING (profile_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()));
CREATE POLICY "creator_profiles_insert_own"
  ON public.creator_profiles FOR INSERT TO authenticated
  WITH CHECK (profile_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()));
CREATE POLICY "creator_profiles_update_own"
  ON public.creator_profiles FOR UPDATE TO authenticated
  USING (profile_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()));

-- 7. daily_checkin_additions — paciente dono + doctor/admin
ALTER TABLE public.daily_checkin_additions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dca_select_own"
  ON public.daily_checkin_additions FOR SELECT TO authenticated
  USING (
    patient_id IN (
      SELECT p.id FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );
CREATE POLICY "dca_insert_own"
  ON public.daily_checkin_additions FOR INSERT TO authenticated
  WITH CHECK (
    patient_id IN (
      SELECT p.id FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );
CREATE POLICY "dca_delete_own"
  ON public.daily_checkin_additions FOR DELETE TO authenticated
  USING (
    patient_id IN (
      SELECT p.id FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );
CREATE POLICY "dca_staff_read"
  ON public.daily_checkin_additions FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role IN ('doctor','admin')));

-- 8. feature_flags — leitura pública; escrita admin
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
CREATE POLICY "feature_flags_select_all" ON public.feature_flags FOR SELECT USING (true);
CREATE POLICY "feature_flags_admin_write"
  ON public.feature_flags FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin'));
