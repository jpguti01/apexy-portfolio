/**
 * Smoke tests for the content_comments migration (20260426_001_catalog_comments.sql).
 *
 * Requires the migration to be applied against the Supabase project pointed at
 * by NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY. Without those env
 * vars the suite is skipped (CI without DB credentials should not fail).
 *
 * Run with:
 *   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
 *   npx vitest run src/lib/catalog/social/migration_comments.test.ts
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

// content_comments ainda não existe no Database gerado (types regenerados em
// task posterior do controller). Declaramos o shape inline pra tipar o cliente
// sem cair em `any`.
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

type CommentsSchema = {
  public: {
    Tables: {
      content_comments: {
        Row: ContentCommentsRow;
        Insert: ContentCommentsInsert;
        Update: ContentCommentsUpdate;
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
const skip = !SUPABASE_URL || !SERVICE_KEY;

describe.skipIf(skip)('content_comments migration schema', () => {
  let core: SupabaseClient<Database>;
  let comments: SupabaseClient<CommentsSchema>;

  let creatorProfileId: string;
  let consumerProfileId: string;
  let contentId: string;

  const stamp = Date.now();
  const createdCommentIds: string[] = [];
  const createdContentIds: string[] = [];
  const createdProfileIds: string[] = [];

  beforeAll(async () => {
    core = createClient<Database>(SUPABASE_URL!, SERVICE_KEY!);
    comments = createClient<CommentsSchema>(SUPABASE_URL!, SERVICE_KEY!);

    const { data: creator, error: cErr } = await core
      .from('profiles')
      .insert({
        user_id: crypto.randomUUID(),
        role: 'patient',
        name: `Comments Migration Creator ${stamp}`,
      })
      .select('id')
      .single();
    if (cErr || !creator) throw new Error(`creator_profile_insert_failed: ${cErr?.message}`);
    creatorProfileId = creator.id;
    createdProfileIds.push(creatorProfileId);

    const { data: consumer, error: conErr } = await core
      .from('profiles')
      .insert({
        user_id: crypto.randomUUID(),
        role: 'patient',
        name: `Comments Migration Consumer ${stamp}`,
      })
      .select('id')
      .single();
    if (conErr || !consumer) throw new Error(`consumer_profile_insert_failed: ${conErr?.message}`);
    consumerProfileId = consumer.id;
    createdProfileIds.push(consumerProfileId);

    const { data: content, error: contentErr } = await core
      .from('content_items')
      .insert({
        creator_id: creatorProfileId,
        kind: 'recipe',
        title: `Migration Comments Content ${stamp}`,
        slug: `migration-comments-${stamp}`,
        status: 'published',
        published_at: new Date().toISOString(),
      })
      .select('id')
      .single();
    if (contentErr || !content) {
      throw new Error(`content_insert_failed: ${contentErr?.message}`);
    }
    contentId = content.id;
    createdContentIds.push(contentId);
  });

  afterAll(async () => {
    if (createdCommentIds.length > 0) {
      await comments.from('content_comments').delete().in('id', createdCommentIds);
    }
    if (createdContentIds.length > 0) {
      await core.from('content_items').delete().in('id', createdContentIds);
    }
    if (createdProfileIds.length > 0) {
      await core.from('profiles').delete().in('id', createdProfileIds);
    }
  });

  it('inserts a valid top-level comment', async () => {
    const { data, error } = await comments
      .from('content_comments')
      .insert({
        content_id: contentId,
        profile_id: consumerProfileId,
        body: 'comentário válido top-level',
      })
      .select('id, parent_comment_id')
      .single();

    expect(error).toBeNull();
    expect(data?.id).toBeTruthy();
    expect(data?.parent_comment_id).toBeNull();
    if (data?.id) createdCommentIds.push(data.id);
  });

  it('rejects body shorter than 1 char (length CHECK)', async () => {
    const { error } = await comments.from('content_comments').insert({
      content_id: contentId,
      profile_id: consumerProfileId,
      body: '',
    });

    expect(error).not.toBeNull();
    expect(error?.message).toMatch(/violates check constraint/i);
  });

  it('rejects body longer than 1500 chars (length CHECK)', async () => {
    const oversize = 'a'.repeat(1501);
    const { error } = await comments.from('content_comments').insert({
      content_id: contentId,
      profile_id: consumerProfileId,
      body: oversize,
    });

    expect(error).not.toBeNull();
    expect(error?.message).toMatch(/violates check constraint/i);
  });

  it('depth-2 comment insert is rejected by trigger', async () => {
    const { data: parent, error: parentErr } = await comments
      .from('content_comments')
      .insert({
        content_id: contentId,
        profile_id: consumerProfileId,
        body: 'parent comment',
      })
      .select('id')
      .single();
    expect(parentErr).toBeNull();
    if (!parent?.id) throw new Error('parent_insert_failed');
    createdCommentIds.push(parent.id);

    const { data: reply, error: replyErr } = await comments
      .from('content_comments')
      .insert({
        content_id: contentId,
        profile_id: creatorProfileId,
        parent_comment_id: parent.id,
        body: 'reply at depth=1',
      })
      .select('id')
      .single();
    expect(replyErr).toBeNull();
    if (!reply?.id) throw new Error('reply_insert_failed');
    createdCommentIds.push(reply.id);

    const { error: depth2Err } = await comments.from('content_comments').insert({
      content_id: contentId,
      profile_id: consumerProfileId,
      parent_comment_id: reply.id,
      body: 'reply at depth=2 (should fail)',
    });

    expect(depth2Err).not.toBeNull();
    expect(depth2Err?.message).toMatch(/comment_depth_exceeded/);
  });

  it('cascade delete: removing content_item removes its comments', async () => {
    const { data: tempContent, error: tempErr } = await core
      .from('content_items')
      .insert({
        creator_id: creatorProfileId,
        kind: 'recipe',
        title: `Cascade Test Content ${stamp}`,
        slug: `cascade-test-${stamp}`,
        status: 'published',
        published_at: new Date().toISOString(),
      })
      .select('id')
      .single();
    expect(tempErr).toBeNull();
    if (!tempContent?.id) throw new Error('temp_content_insert_failed');

    const { data: tempComment, error: tempCommentErr } = await comments
      .from('content_comments')
      .insert({
        content_id: tempContent.id,
        profile_id: consumerProfileId,
        body: 'will be cascaded',
      })
      .select('id')
      .single();
    expect(tempCommentErr).toBeNull();
    if (!tempComment?.id) throw new Error('temp_comment_insert_failed');

    const { error: deleteErr } = await core
      .from('content_items')
      .delete()
      .eq('id', tempContent.id);
    expect(deleteErr).toBeNull();

    const { data: orphan, error: lookupErr } = await comments
      .from('content_comments')
      .select('id')
      .eq('id', tempComment.id)
      .maybeSingle();

    expect(lookupErr).toBeNull();
    expect(orphan).toBeNull();
  });
});
