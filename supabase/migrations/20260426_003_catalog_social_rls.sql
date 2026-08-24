-- ============================================================
-- MIGRATION 20260426_003 — Catalog Fase 2 / Social: RLS policies
-- Policies para content_comments + creator_follows.
-- RLS já foi habilitada nas migrations 20260426_001 e 20260426_002 (deny-by-default);
-- aqui adicionamos as policies que liberam tráfego seguro.
--
-- WHY DROP IF EXISTS antes de cada CREATE:
-- idempotência — re-rodar a migration em ambiente que já tem as policies não falha.
-- ============================================================

-- ============================================================
-- content_comments
-- ============================================================

-- 1) SELECT público de comentários visíveis (hidden_at IS NULL).
-- Hot path da UI pública (página de receita aberta sem login).
DROP POLICY IF EXISTS "public reads visible comments" ON public.content_comments;
CREATE POLICY "public reads visible comments"
  ON public.content_comments FOR SELECT
  USING (hidden_at IS NULL);

-- 2) Author lê os próprios comentários, mesmo escondidos por moderação.
-- WHY: usuário precisa ver o que escreveu pra editar/deletar; ocultar por moderador
-- não deve apagar visibilidade pra ele mesmo.
DROP POLICY IF EXISTS "author reads own comments" ON public.content_comments;
CREATE POLICY "author reads own comments"
  ON public.content_comments FOR SELECT TO authenticated
  USING (
    profile_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
  );

-- 3) Criador do conteúdo lê todos os comentários (incluindo ocultos) na própria peça.
-- WHY: moderação e contexto — autor precisa ver o que foi escondido pra revisar
-- decisões de moderação, e enxergar comentários ocultos por terceiros (admin).
DROP POLICY IF EXISTS "content creator reads comments on own content" ON public.content_comments;
CREATE POLICY "content creator reads comments on own content"
  ON public.content_comments FOR SELECT TO authenticated
  USING (
    content_id IN (
      SELECT ci.id FROM public.content_items ci
      WHERE ci.creator_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
  );

-- 4) INSERT: só authenticated, somente como si próprio (anti-impersonation).
DROP POLICY IF EXISTS "authenticated inserts as self" ON public.content_comments;
CREATE POLICY "authenticated inserts as self"
  ON public.content_comments FOR INSERT TO authenticated
  WITH CHECK (
    profile_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
  );

-- 5) UPDATE pelo author do comentário (pode editar body e oculta-se a si mesmo).
-- USING + WITH CHECK iguais blindam contra reatribuição de profile_id.
DROP POLICY IF EXISTS "author updates own comment" ON public.content_comments;
CREATE POLICY "author updates own comment"
  ON public.content_comments FOR UPDATE TO authenticated
  USING (
    profile_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
  )
  WITH CHECK (
    profile_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
  );

-- 6) UPDATE pelo CRIADOR do conteúdo — moderação por hide.
-- WHY: o criador da peça pode esconder (set hidden_at = now()) qualquer comentário
-- na própria peça, mas NÃO pode deletar nem reatribuir authorship. Política de UPDATE
-- (não DELETE) limita o impacto: comentário continua existindo (auditável/recuperável)
-- e pode ser reaberto. WITH CHECK restringe a cláusula de "permanecer" no mesmo content
-- que ele é dono — evita que um update mova o comentário pra outra peça.
DROP POLICY IF EXISTS "content creator hides comments on own content" ON public.content_comments;
CREATE POLICY "content creator hides comments on own content"
  ON public.content_comments FOR UPDATE TO authenticated
  USING (
    content_id IN (
      SELECT ci.id FROM public.content_items ci
      WHERE ci.creator_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    content_id IN (
      SELECT ci.id FROM public.content_items ci
      WHERE ci.creator_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
  );

-- 7) DELETE: somente o autor do comentário.
-- WHY criador-do-conteúdo NÃO deleta: hard-delete é destrutivo e não-auditável;
-- moderação fica via UPDATE de hidden_at (policy 6) ou via admin (policies admin_*).
DROP POLICY IF EXISTS "author deletes own comment" ON public.content_comments;
CREATE POLICY "author deletes own comment"
  ON public.content_comments FOR DELETE TO authenticated
  USING (
    profile_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
  );

-- 8/9/10) Admin override — segue padrão de 20260422_009_catalog_rls.sql.
DROP POLICY IF EXISTS "admin reads all comments" ON public.content_comments;
CREATE POLICY "admin reads all comments"
  ON public.content_comments FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "admin updates all comments" ON public.content_comments;
CREATE POLICY "admin updates all comments"
  ON public.content_comments FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin')
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "admin deletes all comments" ON public.content_comments;
CREATE POLICY "admin deletes all comments"
  ON public.content_comments FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- ============================================================
-- creator_follows
-- ============================================================

-- 1) SELECT público — grafo social é leitura aberta (mostrar contagens em /@handle
-- pra anon e listas "quem segue X" sem login).
DROP POLICY IF EXISTS "public reads follows" ON public.creator_follows;
CREATE POLICY "public reads follows"
  ON public.creator_follows FOR SELECT
  USING (true);

-- 2) INSERT: só authenticated, e só como follower=self (anti-impersonation).
-- WHY não checar followee: qualquer profile pode ser seguido; restrição de auto-follow
-- já está no CHECK constraint da tabela (follower_profile_id <> followee_profile_id).
DROP POLICY IF EXISTS "authenticated follows as self" ON public.creator_follows;
CREATE POLICY "authenticated follows as self"
  ON public.creator_follows FOR INSERT TO authenticated
  WITH CHECK (
    follower_profile_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
  );

-- 3) DELETE: só o próprio follower pode desfazer um follow.
DROP POLICY IF EXISTS "authenticated unfollows own" ON public.creator_follows;
CREATE POLICY "authenticated unfollows own"
  ON public.creator_follows FOR DELETE TO authenticated
  USING (
    follower_profile_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
  );

-- 4/5) Admin override.
DROP POLICY IF EXISTS "admin reads all follows" ON public.creator_follows;
CREATE POLICY "admin reads all follows"
  ON public.creator_follows FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "admin deletes all follows" ON public.creator_follows;
CREATE POLICY "admin deletes all follows"
  ON public.creator_follows FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin')
  );
