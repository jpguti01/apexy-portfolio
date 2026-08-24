/**
 * Security tests for the catalog social RLS migration
 * (20260426_003_catalog_social_rls.sql).
 *
 * Cobre:
 *  - SELECT público vs hidden_at
 *  - INSERT auth com anti-impersonation
 *  - UPDATE author vs criador-do-conteúdo (moderação por hide)
 *  - DELETE só do autor (criador NÃO deleta, admin sim)
 *  - creator_follows: anon READ-only; INSERT/DELETE só como self
 *  - Admin override em ambas as tabelas
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY +
 * SUPABASE_SERVICE_ROLE_KEY.
 *
 * Run with:
 *   NEXT_PUBLIC_SUPABASE_URL=... NEXT_PUBLIC_SUPABASE_ANON_KEY=... \
 *   SUPABASE_SERVICE_ROLE_KEY=... \
 *   npx vitest run src/lib/catalog/social/migration_rls.test.ts
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

// Schemas inline — content_comments e creator_follows ainda não existem no
// Database gerado (regen é task posterior). Mantém o cliente tipado sem `any`.
type ContentCommentsRow = {
  id: string;
  content_id: string;
  profile_id: string;
  parent_comment_id: string | null;
  body: string;
  hidden_at: string | null;
  created_at: string;
  updated_at: string;
};
type ContentCommentsInsert = {
  id?: string;
  content_id: string;
  profile_id: string;
  parent_comment_id?: string | null;
  body: string;
  hidden_at?: string | null;
  created_at?: string;
  updated_at?: string;
};
type ContentCommentsUpdate = Partial<ContentCommentsInsert>;

type CreatorFollowsRow = {
  follower_profile_id: string;
  followee_profile_id: string;
  created_at: string;
};
type CreatorFollowsInsert = {
  follower_profile_id: string;
  followee_profile_id: string;
  created_at?: string;
};
type CreatorFollowsUpdate = Partial<CreatorFollowsInsert>;

type SocialSchema = {
  public: {
    Tables: {
      content_comments: {
        Row: ContentCommentsRow;
        Insert: ContentCommentsInsert;
        Update: ContentCommentsUpdate;
        Relationships: [];
      };
      creator_follows: {
        Row: CreatorFollowsRow;
        Insert: CreatorFollowsInsert;
        Update: CreatorFollowsUpdate;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const skip = !SUPABASE_URL || !SERVICE_KEY || !ANON_KEY;

type AuthClient = SupabaseClient<SocialSchema>;

/**
 * Cria um Supabase client com sessão autenticada como o usuário recém-criado.
 * Cada client tem persistSession:false pra evitar cross-talk de storage entre
 * contextos distintos rodando no mesmo processo de teste.
 */
async function makeUserClient(
  url: string,
  anonKey: string,
  email: string,
  password: string,
): Promise<AuthClient> {
  const c = createClient<SocialSchema>(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`signin_failed_${email}: ${error.message}`);
  return c;
}

describe.skipIf(skip)('catalog social RLS policies', () => {
  // Service-role: bypassa RLS, usado pra seed/cleanup.
  let core: SupabaseClient<Database>;
  let coreSocial: SupabaseClient<SocialSchema>;

  // Clientes auth-context.
  let anon: AuthClient;
  let userA: AuthClient;
  let userB: AuthClient;
  let creatorClient: AuthClient;
  let adminClient: AuthClient;

  // IDs (auth users + profiles).
  let userAAuthId: string;
  let userBAuthId: string;
  let creatorAuthId: string;
  let adminAuthId: string;
  let userAProfileId: string;
  let userBProfileId: string;
  let creatorProfileId: string;
  let _adminProfileId: string;

  // Seed data.
  let contentId: string;
  let visibleCommentByA: string;
  let hiddenCommentByB: string;

  const stamp = Date.now();
  const PASSWORD = 'TestRls!Pass#2026';
  const createdUserIds: string[] = [];
  const createdProfileIds: string[] = [];
  const createdContentIds: string[] = [];
  const createdCommentIds: string[] = [];

  beforeAll(async () => {
    core = createClient<Database>(SUPABASE_URL!, SERVICE_KEY!);
    coreSocial = createClient<SocialSchema>(SUPABASE_URL!, SERVICE_KEY!);

    // Anon client (sem session).
    anon = createClient<SocialSchema>(SUPABASE_URL!, ANON_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // 1. Cria 4 auth users (userA, userB, creator, admin) via service role.
    const buildEmail = (label: string) => `rls-${label}-${stamp}@apex-test.local`;

    const createAuth = async (label: string) => {
      const { data, error } = await core.auth.admin.createUser({
        email: buildEmail(label),
        password: PASSWORD,
        email_confirm: true,
      });
      if (error || !data.user) {
        throw new Error(`create_auth_user_failed_${label}: ${error?.message}`);
      }
      createdUserIds.push(data.user.id);
      return data.user.id;
    };

    userAAuthId = await createAuth('a');
    userBAuthId = await createAuth('b');
    creatorAuthId = await createAuth('creator');
    adminAuthId = await createAuth('admin');

    // 2. Cria profiles ligados aos auth users.
    const createProfile = async (
      authUserId: string,
      role: 'patient' | 'doctor' | 'admin',
      name: string,
    ) => {
      const { data, error } = await core
        .from('profiles')
        .insert({ user_id: authUserId, role, name })
        .select('id')
        .single();
      if (error || !data) throw new Error(`profile_insert_failed_${name}: ${error?.message}`);
      createdProfileIds.push(data.id);
      return data.id;
    };

    userAProfileId = await createProfile(userAAuthId, 'patient', `RLS UserA ${stamp}`);
    userBProfileId = await createProfile(userBAuthId, 'patient', `RLS UserB ${stamp}`);
    creatorProfileId = await createProfile(
      creatorAuthId,
      'patient',
      `RLS Creator ${stamp}`,
    );
    _adminProfileId = await createProfile(adminAuthId, 'admin', `RLS Admin ${stamp}`);

    // 3. Cria content_item de propriedade do creator.
    const { data: content, error: contentErr } = await core
      .from('content_items')
      .insert({
        creator_id: creatorProfileId,
        kind: 'recipe',
        title: `RLS Test Content ${stamp}`,
        slug: `rls-test-${stamp}`,
        status: 'published',
        published_at: new Date().toISOString(),
      })
      .select('id')
      .single();
    if (contentErr || !content) throw new Error(`content_insert_failed: ${contentErr?.message}`);
    contentId = content.id;
    createdContentIds.push(contentId);

    // 4. Seed comentários: um visível (userA), um oculto (userB).
    const { data: c1, error: c1Err } = await coreSocial
      .from('content_comments')
      .insert({
        content_id: contentId,
        profile_id: userAProfileId,
        body: 'visible comment by A',
      })
      .select('id')
      .single();
    if (c1Err || !c1) throw new Error(`c1_insert_failed: ${c1Err?.message}`);
    visibleCommentByA = c1.id;
    createdCommentIds.push(visibleCommentByA);

    const { data: c2, error: c2Err } = await coreSocial
      .from('content_comments')
      .insert({
        content_id: contentId,
        profile_id: userBProfileId,
        body: 'hidden comment by B',
        hidden_at: new Date().toISOString(),
      })
      .select('id')
      .single();
    if (c2Err || !c2) throw new Error(`c2_insert_failed: ${c2Err?.message}`);
    hiddenCommentByB = c2.id;
    createdCommentIds.push(hiddenCommentByB);

    // 5. Sign-in dos clientes.
    userA = await makeUserClient(SUPABASE_URL!, ANON_KEY!, buildEmail('a'), PASSWORD);
    userB = await makeUserClient(SUPABASE_URL!, ANON_KEY!, buildEmail('b'), PASSWORD);
    creatorClient = await makeUserClient(
      SUPABASE_URL!,
      ANON_KEY!,
      buildEmail('creator'),
      PASSWORD,
    );
    adminClient = await makeUserClient(
      SUPABASE_URL!,
      ANON_KEY!,
      buildEmail('admin'),
      PASSWORD,
    );
  });

  afterAll(async () => {
    // 1. Comments — apaga via service-role (bypassa RLS).
    if (createdCommentIds.length > 0) {
      await coreSocial.from('content_comments').delete().in('id', createdCommentIds);
    }
    // 2. Follows — cascade via profiles, mas garantia explícita.
    if (createdProfileIds.length > 0) {
      await coreSocial
        .from('creator_follows')
        .delete()
        .in('follower_profile_id', createdProfileIds);
      await coreSocial
        .from('creator_follows')
        .delete()
        .in('followee_profile_id', createdProfileIds);
    }
    // 3. Content.
    if (createdContentIds.length > 0) {
      await core.from('content_items').delete().in('id', createdContentIds);
    }
    // 4. Profiles.
    if (createdProfileIds.length > 0) {
      await core.from('profiles').delete().in('id', createdProfileIds);
    }
    // 5. Auth users.
    for (const uid of createdUserIds) {
      await core.auth.admin.deleteUser(uid);
    }
  });

  // ============================================================
  // content_comments — leitura
  // ============================================================

  it('anon vê comentários visíveis mas NÃO os ocultos', async () => {
    const visible = await anon
      .from('content_comments')
      .select('id, hidden_at')
      .eq('content_id', contentId);
    expect(visible.error).toBeNull();
    const ids = (visible.data ?? []).map((r) => r.id);
    expect(ids).toContain(visibleCommentByA);
    expect(ids).not.toContain(hiddenCommentByB);
    // E confirma que tudo que voltou tem hidden_at NULL.
    for (const r of visible.data ?? []) {
      expect(r.hidden_at).toBeNull();
    }
  });

  it('autor vê o próprio comentário oculto (userB lê hiddenCommentByB)', async () => {
    const { data, error } = await userB
      .from('content_comments')
      .select('id')
      .eq('id', hiddenCommentByB)
      .maybeSingle();
    expect(error).toBeNull();
    expect(data?.id).toBe(hiddenCommentByB);
  });

  it('criador do conteúdo vê todos comentários (incluindo ocultos)', async () => {
    const { data, error } = await creatorClient
      .from('content_comments')
      .select('id')
      .eq('content_id', contentId);
    expect(error).toBeNull();
    const ids = (data ?? []).map((r) => r.id);
    expect(ids).toContain(visibleCommentByA);
    expect(ids).toContain(hiddenCommentByB);
  });

  // ============================================================
  // content_comments — INSERT (anti-impersonation)
  // ============================================================

  it('userA insere com profile_id próprio mas NÃO impersona userB', async () => {
    // OK: userA como ele mesmo.
    const ok = await userA
      .from('content_comments')
      .insert({
        content_id: contentId,
        profile_id: userAProfileId,
        body: `userA self ${stamp}`,
      })
      .select('id')
      .single();
    expect(ok.error).toBeNull();
    if (ok.data?.id) createdCommentIds.push(ok.data.id);

    // BLOQUEADO: userA tentando inserir como userB.
    const bad = await userA.from('content_comments').insert({
      content_id: contentId,
      profile_id: userBProfileId,
      body: `userA impersonando userB ${stamp}`,
    });
    expect(bad.error).not.toBeNull();
    expect(bad.error?.message).toMatch(/row-level security|violates/i);
  });

  // ============================================================
  // content_comments — UPDATE
  // ============================================================

  it('userA edita o próprio body; userA NÃO edita o body do userB', async () => {
    const newBody = `edited body by A ${stamp}`;
    const ownEdit = await userA
      .from('content_comments')
      .update({ body: newBody })
      .eq('id', visibleCommentByA)
      .select('id, body')
      .single();
    expect(ownEdit.error).toBeNull();
    expect(ownEdit.data?.body).toBe(newBody);

    // Tentativa: userA editando o body de userB. RLS retorna 0 linhas (não é erro,
    // mas nenhuma linha bate na policy USING).
    const fakeBody = `userA tentando alterar B ${stamp}`;
    const cross = await userA
      .from('content_comments')
      .update({ body: fakeBody })
      .eq('id', hiddenCommentByB)
      .select('id');
    expect(cross.error).toBeNull();
    expect(cross.data ?? []).toHaveLength(0);

    // Verificação independente: o body de B continua intacto.
    const { data: stillB } = await coreSocial
      .from('content_comments')
      .select('body')
      .eq('id', hiddenCommentByB)
      .single();
    expect(stillB?.body).not.toBe(fakeBody);
  });

  it('criador esconde comentário alheio (set hidden_at) mas NÃO deleta', async () => {
    // Cria um comentário fresco do userB no content do creator pra esconder.
    const { data: fresh, error: insErr } = await coreSocial
      .from('content_comments')
      .insert({
        content_id: contentId,
        profile_id: userBProfileId,
        body: `to-be-hidden ${stamp}`,
      })
      .select('id')
      .single();
    expect(insErr).toBeNull();
    if (!fresh?.id) throw new Error('fresh_comment_insert_failed');
    createdCommentIds.push(fresh.id);

    // Creator (UPDATE) — pode setar hidden_at.
    const hideRes = await creatorClient
      .from('content_comments')
      .update({ hidden_at: new Date().toISOString() })
      .eq('id', fresh.id)
      .select('id, hidden_at')
      .single();
    expect(hideRes.error).toBeNull();
    expect(hideRes.data?.hidden_at).toBeTruthy();

    // Creator (DELETE) — bloqueado: não há policy de DELETE pra content creator.
    const delRes = await creatorClient
      .from('content_comments')
      .delete()
      .eq('id', fresh.id)
      .select('id');
    expect(delRes.error).toBeNull();
    expect(delRes.data ?? []).toHaveLength(0);

    // Confirmação independente: comentário ainda existe.
    const { data: still } = await coreSocial
      .from('content_comments')
      .select('id')
      .eq('id', fresh.id)
      .maybeSingle();
    expect(still?.id).toBe(fresh.id);
  });

  // ============================================================
  // content_comments — DELETE
  // ============================================================

  it('userA deleta o próprio comentário; userA NÃO deleta comentário do userB', async () => {
    // Cria um descartável de userA via service role.
    const { data: throwaway, error: e1 } = await coreSocial
      .from('content_comments')
      .insert({
        content_id: contentId,
        profile_id: userAProfileId,
        body: `to-delete-by-A ${stamp}`,
      })
      .select('id')
      .single();
    expect(e1).toBeNull();
    if (!throwaway?.id) throw new Error('throwaway_a_failed');
    createdCommentIds.push(throwaway.id);

    // userA delete próprio: OK.
    const okDel = await userA
      .from('content_comments')
      .delete()
      .eq('id', throwaway.id)
      .select('id');
    expect(okDel.error).toBeNull();
    expect(okDel.data ?? []).toHaveLength(1);

    // userA tenta deletar comentário do userB (hiddenCommentByB) — 0 linhas.
    const crossDel = await userA
      .from('content_comments')
      .delete()
      .eq('id', hiddenCommentByB)
      .select('id');
    expect(crossDel.error).toBeNull();
    expect(crossDel.data ?? []).toHaveLength(0);

    // Confirmação: B segue ali.
    const { data: stillB } = await coreSocial
      .from('content_comments')
      .select('id')
      .eq('id', hiddenCommentByB)
      .maybeSingle();
    expect(stillB?.id).toBe(hiddenCommentByB);
  });

  // ============================================================
  // creator_follows
  // ============================================================

  it('anon NÃO insere follow', async () => {
    const { error } = await anon.from('creator_follows').insert({
      follower_profile_id: userAProfileId,
      followee_profile_id: creatorProfileId,
    });
    expect(error).not.toBeNull();
    expect(error?.message).toMatch(/row-level security|violates|permission/i);
  });

  it('userA segue userB; userA NÃO insere follow com follower=userB (impersonation)', async () => {
    // OK: userA como follower próprio.
    const ok = await userA.from('creator_follows').insert({
      follower_profile_id: userAProfileId,
      followee_profile_id: userBProfileId,
    });
    expect(ok.error).toBeNull();

    // Bloqueado: userA tentando registrar follow alheio.
    const bad = await userA.from('creator_follows').insert({
      follower_profile_id: userBProfileId,
      followee_profile_id: creatorProfileId,
    });
    expect(bad.error).not.toBeNull();
    expect(bad.error?.message).toMatch(/row-level security|violates/i);
  });

  it('userA deleta o próprio follow; userA NÃO deleta follow alheio', async () => {
    // Seed um follow alheio (userB → creator) via service role.
    const seed = await coreSocial.from('creator_follows').insert({
      follower_profile_id: userBProfileId,
      followee_profile_id: creatorProfileId,
    });
    expect(seed.error).toBeNull();

    // userA tenta deletar o follow alheio: 0 linhas afetadas.
    const crossDel = await userA
      .from('creator_follows')
      .delete()
      .eq('follower_profile_id', userBProfileId)
      .eq('followee_profile_id', creatorProfileId)
      .select('follower_profile_id');
    expect(crossDel.error).toBeNull();
    expect(crossDel.data ?? []).toHaveLength(0);

    // Confirmação: ainda existe.
    const stillThere = await coreSocial
      .from('creator_follows')
      .select('follower_profile_id')
      .eq('follower_profile_id', userBProfileId)
      .eq('followee_profile_id', creatorProfileId)
      .maybeSingle();
    expect(stillThere.data).not.toBeNull();

    // userA deletando o próprio follow (userA → userB) — OK.
    const ownDel = await userA
      .from('creator_follows')
      .delete()
      .eq('follower_profile_id', userAProfileId)
      .eq('followee_profile_id', userBProfileId)
      .select('follower_profile_id');
    expect(ownDel.error).toBeNull();
    expect(ownDel.data ?? []).toHaveLength(1);
  });

  // ============================================================
  // Admin override
  // ============================================================

  it('admin lê todos os comentários (incluindo hidden_at IS NOT NULL) e deleta qualquer um', async () => {
    // Cria fresh hidden comment pra deletar.
    const { data: trg, error: trgErr } = await coreSocial
      .from('content_comments')
      .insert({
        content_id: contentId,
        profile_id: userAProfileId,
        body: `admin-target ${stamp}`,
        hidden_at: new Date().toISOString(),
      })
      .select('id')
      .single();
    expect(trgErr).toBeNull();
    if (!trg?.id) throw new Error('admin_target_insert_failed');
    createdCommentIds.push(trg.id);

    // SELECT: admin enxerga inclusive os hidden.
    const { data: allRows, error: selErr } = await adminClient
      .from('content_comments')
      .select('id, hidden_at')
      .eq('content_id', contentId);
    expect(selErr).toBeNull();
    const ids = (allRows ?? []).map((r) => r.id);
    expect(ids).toContain(trg.id);
    const hiddenSeen = (allRows ?? []).some((r) => r.hidden_at !== null);
    expect(hiddenSeen).toBe(true);

    // DELETE: admin pode hard-delete.
    const delRes = await adminClient
      .from('content_comments')
      .delete()
      .eq('id', trg.id)
      .select('id');
    expect(delRes.error).toBeNull();
    expect(delRes.data ?? []).toHaveLength(1);
  });
});
