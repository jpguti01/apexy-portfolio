/**
 * Catálogo Fase 2 — E2E smoke (intentionally `describe.skip`).
 *
 * Roda contra um Supabase real (local ou dev). Cobre o fluxo ponta-a-ponta:
 *   A publica conteúdo → B comenta → A oculta → B segue A → A vê follower
 *   count incrementado → B abre /catalogo/seguindo → vê o conteúdo de A.
 *
 * Não roda em CI por default — depende de credenciais e cleanup garantido.
 * Habilita removendo o `.skip` e exportando NEXT_PUBLIC_SUPABASE_URL +
 * SUPABASE_SERVICE_ROLE_KEY.
 *
 * WHY skip: o suite vitest deve passar zero-config; este arquivo serve
 * como runbook executável quando a infra de QA estiver pronta.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { listFollowingFeed, getCreatorByHandle } from './queries';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const skip = !SUPABASE_URL || !SERVICE_KEY;

describe.skip('catalog social — E2E smoke', () => {
  let sb: SupabaseClient<Database>;
  const stamp = Date.now();
  const cleanup: { profileIds: string[]; contentIds: string[] } = {
    profileIds: [],
    contentIds: [],
  };

  let profileA: string;
  let profileB: string;
  let creatorAHandle: string;
  let contentA: string;

  beforeAll(async () => {
    if (skip) return;
    sb = createClient<Database>(SUPABASE_URL!, SERVICE_KEY!);

    // Cria 2 profiles
    const { data: pa } = await sb
      .from('profiles')
      .insert({
        user_id: crypto.randomUUID(),
        role: 'patient',
        name: `E2E A ${stamp}`,
      })
      .select('id')
      .single();
    profileA = pa!.id;
    cleanup.profileIds.push(profileA);

    const { data: pb } = await sb
      .from('profiles')
      .insert({
        user_id: crypto.randomUUID(),
        role: 'patient',
        name: `E2E B ${stamp}`,
      })
      .select('id')
      .single();
    profileB = pb!.id;
    cleanup.profileIds.push(profileB);

    // Cria creator_profile pra A (B segue A; só A precisa de handle público)
    creatorAHandle = `e2e_a_${stamp}`;
    await sb.from('creator_profiles').insert({
      profile_id: profileA,
      handle: creatorAHandle,
      bio: 'E2E creator A',
    });

    // A publica content
    const { data: ci } = await sb
      .from('content_items')
      .insert({
        creator_id: profileA,
        kind: 'recipe',
        title: `E2E Receita ${stamp}`,
        slug: `e2e-receita-${stamp}`,
        status: 'published',
        published_at: new Date().toISOString(),
      })
      .select('id')
      .single();
    contentA = ci!.id;
    cleanup.contentIds.push(contentA);
  });

  afterAll(async () => {
    if (skip) return;
    if (cleanup.contentIds.length) {
      await sb.from('content_items').delete().in('id', cleanup.contentIds);
    }
    if (cleanup.profileIds.length) {
      await sb.from('profiles').delete().in('id', cleanup.profileIds);
    }
  });

  it('B comenta na peça de A', async () => {
    const { data, error } = await sb
      .from('content_comments')
      .insert({
        content_id: contentA,
        profile_id: profileB,
        body: 'Comentário E2E de B',
      })
      .select('id, hidden_at')
      .single();
    expect(error).toBeNull();
    expect(data?.hidden_at).toBeNull();
  });

  it('A oculta o comentário de B (set hidden_at)', async () => {
    const { data: comment } = await sb
      .from('content_comments')
      .select('id')
      .eq('content_id', contentA)
      .eq('profile_id', profileB)
      .maybeSingle();
    expect(comment).toBeTruthy();

    const { error } = await sb
      .from('content_comments')
      .update({ hidden_at: new Date().toISOString() })
      .eq('id', comment!.id);
    expect(error).toBeNull();
  });

  it('B segue A — counter incrementado', async () => {
    const { error: fErr } = await sb.from('creator_follows').insert({
      follower_profile_id: profileB,
      followee_profile_id: profileA,
    });
    expect(fErr).toBeNull();

    const { data: a } = await sb
      .from('creator_profiles')
      .select('followers_count')
      .eq('profile_id', profileA)
      .single();
    expect(a?.followers_count).toBeGreaterThanOrEqual(1);
  });

  it('B vê o feed /catalogo/seguindo retornando o conteúdo de A', async () => {
    const { items } = await listFollowingFeed(sb, {
      follower_profile_id: profileB,
      limit: 30,
    });
    expect(items.some((i) => i.id === contentA)).toBe(true);
  });

  it('getCreatorByHandle retorna A com followers_count atualizado', async () => {
    const creator = await getCreatorByHandle(sb, creatorAHandle);
    expect(creator).toBeTruthy();
    expect(creator!.profile_id).toBe(profileA);
    expect(creator!.followers_count).toBeGreaterThanOrEqual(1);
  });
});
