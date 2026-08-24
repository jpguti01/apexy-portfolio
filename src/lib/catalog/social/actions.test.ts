import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * Tests for the social server actions. We exercise only the `*WithClient`
 * variants so we never need a real Supabase or Next.js runtime — same shape
 * as Fase 1's `actions.test.ts`.
 *
 * `next/cache` and `@/lib/supabase/server` are mocked at the module boundary:
 *  - `revalidatePath` becomes a spy so we can assert that successful mutations
 *    invalidate the right route(s) and never fire on an error path.
 *  - `createClient` is mocked to a noop because the *WithClient functions
 *    don't invoke it; the mock just prevents the import side-effect of pulling
 *    in `next/headers` from blowing up under vitest.
 */
vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

import { revalidatePath } from 'next/cache';
import {
  createCommentWithClient,
  deleteCommentWithClient,
  hideCommentWithClient,
  toggleFollowWithClient,
} from './actions';

const PROFILE = '11111111-1111-4111-8111-111111111111';
const OTHER_PROFILE = '22222222-2222-4222-8222-222222222222';
const CONTENT = '33333333-3333-4333-8333-333333333333';
const COMMENT = '44444444-4444-4444-8444-444444444444';
const SLUG = 'minha-receita';

// ---------- Builder mock infra ----------

type Result = { data: unknown; error: unknown };

interface BuilderCalls {
  select: unknown[][];
  insert: unknown[][];
  update: unknown[][];
  delete: unknown[][];
  eq: unknown[][];
  gte: unknown[][];
  lt: unknown[][];
}

interface MockBuilder {
  calls: BuilderCalls;
  select: (...a: unknown[]) => MockBuilder;
  insert: (...a: unknown[]) => MockBuilder;
  update: (...a: unknown[]) => MockBuilder;
  delete: (...a: unknown[]) => MockBuilder;
  eq: (...a: unknown[]) => MockBuilder;
  gte: (...a: unknown[]) => MockBuilder;
  lt: (...a: unknown[]) => MockBuilder;
  maybeSingle: () => Promise<Result>;
  single: () => Promise<Result>;
  then: <T>(resolve: (v: Result) => T) => Promise<T>;
}

function makeBuilder(result: Result | (() => Result)): MockBuilder {
  const resolve = (): Result => (typeof result === 'function' ? result() : result);
  const calls: BuilderCalls = {
    select: [],
    insert: [],
    update: [],
    delete: [],
    eq: [],
    gte: [],
    lt: [],
  };
  const b: MockBuilder = {
    calls,
    select: (...a) => {
      calls.select.push(a);
      return b;
    },
    insert: (...a) => {
      calls.insert.push(a);
      return b;
    },
    update: (...a) => {
      calls.update.push(a);
      return b;
    },
    delete: (...a) => {
      calls.delete.push(a);
      return b;
    },
    eq: (...a) => {
      calls.eq.push(a);
      return b;
    },
    gte: (...a) => {
      calls.gte.push(a);
      return b;
    },
    lt: (...a) => {
      calls.lt.push(a);
      return b;
    },
    maybeSingle: () => Promise.resolve(resolve()),
    single: () => Promise.resolve(resolve()),
    then: (r) => Promise.resolve(r(resolve())),
  };
  return b;
}

interface TableSpec {
  result: Result | (() => Result);
}

/**
 * Build a fake Supabase client whose `.from(table)` returns a fresh builder
 * for each call. Each table has a queue of specs — `.shift()` on every call
 * so multi-step actions (e.g. `createComment` reads `content_items` after
 * inserting into `content_comments`) can return different results per step.
 */
function makeSb(tables: Record<string, TableSpec | TableSpec[]>) {
  const queues: Record<string, TableSpec[]> = {};
  for (const [k, v] of Object.entries(tables)) {
    queues[k] = Array.isArray(v) ? [...v] : [v];
  }
  const builders: { table: string; builder: MockBuilder }[] = [];
  return {
    from: (t: string) => {
      const spec = queues[t]?.shift();
      const fallback: TableSpec = { result: { data: null, error: null } };
      const useSpec = spec ?? fallback;
      const builder = makeBuilder(useSpec.result);
      builders.push({ table: t, builder });
      return builder;
    },
    __builders: builders,
  } as unknown as Parameters<typeof createCommentWithClient>[0] & {
    __builders: { table: string; builder: MockBuilder }[];
  };
}

function buildersFor(
  sb: ReturnType<typeof makeSb>,
  table: string
): MockBuilder[] {
  return (sb as unknown as { __builders: { table: string; builder: MockBuilder }[] })
    .__builders.filter((b) => b.table === table)
    .map((b) => b.builder);
}

beforeEach(() => {
  vi.mocked(revalidatePath).mockClear();
});

// ---------- createCommentWithClient ----------

describe('createCommentWithClient', () => {
  it('invalid input → reason=invalid_input', async () => {
    const sb = makeSb({});
    const r = await createCommentWithClient(sb, PROFILE, {
      content_id: 'not-a-uuid',
      body: '',
    });
    expect(r).toEqual({ ok: false, reason: 'invalid_input' });
    // No DB call beyond schema validation.
    expect(buildersFor(sb, 'content_comments')).toHaveLength(0);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('quota exceeded → reason=quota_exceeded with reset_at', async () => {
    // checkCommentQuotaWithClient looks up patients then content_comments
    // (the count query for the day). Make patient FREE and the count == cap.
    const sb = makeSb({
      patients: { result: { data: { subscription_tier: 'free' }, error: null } },
      content_comments: { result: { data: null, error: null, count: 10 } as Result },
    });
    // We need `count` on the resolved object since the query uses
    // `.select('id', { count: 'exact', head: true })`. Patch the builder
    // factory by overriding the `then` handler manually.
    const r = await createCommentWithClient(sb, PROFILE, {
      content_id: CONTENT,
      body: 'hello',
    });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.reason).toBe('quota_exceeded');
      expect(typeof r.reset_at).toBe('string');
      expect(new Date(r.reset_at!).getTime()).toBeGreaterThan(Date.now() - 1000);
    }
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('happy path → inserts row, revalidates content page, returns comment_id', async () => {
    const sb = makeSb({
      patients: { result: { data: null, error: null } }, // doctor/admin → bypass cap
      content_comments: {
        result: { data: { id: COMMENT, content_id: CONTENT }, error: null },
      },
      content_items: { result: { data: { slug: SLUG }, error: null } },
    });
    const r = await createCommentWithClient(sb, PROFILE, {
      content_id: CONTENT,
      body: 'this looks great!',
    });
    expect(r).toEqual({ ok: true, comment_id: COMMENT });
    expect(revalidatePath).toHaveBeenCalledWith(`/catalogo/c/${SLUG}`);

    const inserts = buildersFor(sb, 'content_comments')[0]?.calls.insert ?? [];
    expect(inserts).toHaveLength(1);
    const payload = inserts[0]?.[0] as Record<string, unknown>;
    expect(payload).toMatchObject({
      content_id: CONTENT,
      profile_id: PROFILE,
      parent_comment_id: null,
      body: 'this looks great!',
    });
  });

  it('parent depth exceeded → reason=parent_depth_exceeded (Postgres trigger)', async () => {
    const sb = makeSb({
      patients: { result: { data: null, error: null } },
      content_comments: {
        result: {
          data: null,
          error: { message: 'comment_depth_exceeded: max depth is 1' },
        },
      },
    });
    const r = await createCommentWithClient(sb, PROFILE, {
      content_id: CONTENT,
      body: 'reply to a reply',
      parent_comment_id: COMMENT,
    });
    expect(r).toEqual({ ok: false, reason: 'parent_depth_exceeded' });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('non-existent content_id → reason=content_not_found (FK violation)', async () => {
    const sb = makeSb({
      patients: { result: { data: null, error: null } },
      content_comments: {
        result: {
          data: null,
          error: {
            message:
              'insert or update on table "content_comments" violates foreign key constraint "content_comments_content_id_fkey"',
          },
        },
      },
    });
    const r = await createCommentWithClient(sb, PROFILE, {
      content_id: CONTENT,
      body: 'hi',
    });
    expect(r).toEqual({ ok: false, reason: 'content_not_found' });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('non-existent parent_comment_id → reason=parent_not_found (FK violation)', async () => {
    const sb = makeSb({
      patients: { result: { data: null, error: null } },
      content_comments: {
        result: {
          data: null,
          error: {
            message:
              'insert or update on table "content_comments" violates foreign key constraint "content_comments_parent_comment_id_fkey"',
          },
        },
      },
    });
    const r = await createCommentWithClient(sb, PROFILE, {
      content_id: CONTENT,
      parent_comment_id: COMMENT,
      body: 'hi',
    });
    expect(r).toEqual({ ok: false, reason: 'parent_not_found' });
  });
});

// ---------- deleteCommentWithClient ----------

describe('deleteCommentWithClient', () => {
  it('comment not found → reason=comment_not_found', async () => {
    const sb = makeSb({
      content_comments: { result: { data: null, error: null } },
    });
    const r = await deleteCommentWithClient(sb, PROFILE, COMMENT);
    expect(r).toEqual({ ok: false, reason: 'comment_not_found' });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('caller is not the author → reason=not_owner', async () => {
    const sb = makeSb({
      content_comments: {
        result: {
          data: { id: COMMENT, profile_id: OTHER_PROFILE, content_id: CONTENT },
          error: null,
        },
      },
    });
    const r = await deleteCommentWithClient(sb, PROFILE, COMMENT);
    expect(r).toEqual({ ok: false, reason: 'not_owner' });
    // Crucially, no DELETE was issued.
    const builders = buildersFor(sb, 'content_comments');
    expect(builders).toHaveLength(1);
    expect(builders[0]?.calls.delete).toEqual([]);
  });

  it('happy path → DELETE executed and content page revalidated', async () => {
    const sb = makeSb({
      content_comments: [
        // 1st call: SELECT to verify ownership.
        {
          result: {
            data: { id: COMMENT, profile_id: PROFILE, content_id: CONTENT },
            error: null,
          },
        },
        // 2nd call: DELETE returns no error.
        { result: { data: null, error: null } },
      ],
      content_items: { result: { data: { slug: SLUG }, error: null } },
    });
    const r = await deleteCommentWithClient(sb, PROFILE, COMMENT);
    expect(r).toEqual({ ok: true });
    expect(revalidatePath).toHaveBeenCalledWith(`/catalogo/c/${SLUG}`);

    const builders = buildersFor(sb, 'content_comments');
    expect(builders).toHaveLength(2);
    expect(builders[1]?.calls.delete).toHaveLength(1);
    expect(builders[1]?.calls.eq).toContainEqual(['id', COMMENT]);
  });
});

// ---------- hideCommentWithClient ----------

describe('hideCommentWithClient', () => {
  it('invalid input → reason=invalid_input', async () => {
    const sb = makeSb({});
    const r = await hideCommentWithClient(sb, PROFILE, { comment_id: 'nope' });
    expect(r).toEqual({ ok: false, reason: 'invalid_input' });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('comment not found → reason=comment_not_found', async () => {
    const sb = makeSb({
      content_comments: { result: { data: null, error: null } },
    });
    const r = await hideCommentWithClient(sb, PROFILE, { comment_id: COMMENT });
    expect(r).toEqual({ ok: false, reason: 'comment_not_found' });
  });

  it('caller is not the content creator → reason=not_creator', async () => {
    const sb = makeSb({
      content_comments: {
        result: {
          data: { id: COMMENT, content_id: CONTENT, hidden_at: null },
          error: null,
        },
      },
      content_items: {
        result: {
          data: { creator_id: OTHER_PROFILE, slug: SLUG },
          error: null,
        },
      },
    });
    const r = await hideCommentWithClient(sb, PROFILE, { comment_id: COMMENT });
    expect(r).toEqual({ ok: false, reason: 'not_creator' });
    // No UPDATE issued.
    const builders = buildersFor(sb, 'content_comments');
    expect(builders[0]?.calls.update).toEqual([]);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('happy path (was visible) → sets hidden_at and revalidates', async () => {
    const sb = makeSb({
      content_comments: [
        {
          result: {
            data: { id: COMMENT, content_id: CONTENT, hidden_at: null },
            error: null,
          },
        },
        // UPDATE returns no error.
        { result: { data: null, error: null } },
      ],
      content_items: {
        result: { data: { creator_id: PROFILE, slug: SLUG }, error: null },
      },
    });
    const r = await hideCommentWithClient(sb, PROFILE, { comment_id: COMMENT });
    expect(r).toEqual({ ok: true });
    expect(revalidatePath).toHaveBeenCalledWith(`/catalogo/c/${SLUG}`);

    const builders = buildersFor(sb, 'content_comments');
    expect(builders).toHaveLength(2);
    const updates = builders[1]?.calls.update ?? [];
    expect(updates).toHaveLength(1);
    const payload = updates[0]?.[0] as Record<string, unknown>;
    expect(payload).toHaveProperty('hidden_at');
    expect(typeof payload.hidden_at).toBe('string');
  });

  it('idempotent (already hidden) → returns ok without UPDATE', async () => {
    const sb = makeSb({
      content_comments: {
        result: {
          data: {
            id: COMMENT,
            content_id: CONTENT,
            hidden_at: '2026-04-20T00:00:00Z',
          },
          error: null,
        },
      },
      content_items: {
        result: { data: { creator_id: PROFILE, slug: SLUG }, error: null },
      },
    });
    const r = await hideCommentWithClient(sb, PROFILE, { comment_id: COMMENT });
    expect(r).toEqual({ ok: true });
    // Only the initial SELECT happened, no UPDATE.
    const builders = buildersFor(sb, 'content_comments');
    expect(builders).toHaveLength(1);
    expect(builders[0]?.calls.update).toEqual([]);
    // Revalidate is still called — the route may be cached with the
    // already-hidden state, and a no-op is cheap.
    expect(revalidatePath).toHaveBeenCalledWith(`/catalogo/c/${SLUG}`);
  });
});

// ---------- toggleFollowWithClient ----------

describe('toggleFollowWithClient', () => {
  it('invalid input → reason=invalid_input', async () => {
    const sb = makeSb({});
    const r = await toggleFollowWithClient(sb, PROFILE, {
      target_profile_id: 'nope',
    });
    expect(r).toEqual({ ok: false, reason: 'invalid_input' });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('self-follow → reason=self_follow (no DB call)', async () => {
    const sb = makeSb({});
    const r = await toggleFollowWithClient(sb, PROFILE, {
      target_profile_id: PROFILE,
    });
    expect(r).toEqual({ ok: false, reason: 'self_follow' });
    expect(buildersFor(sb, 'creator_follows')).toHaveLength(0);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('not following yet → INSERT and now_following=true', async () => {
    const sb = makeSb({
      creator_follows: [
        // SELECT existing returns null.
        { result: { data: null, error: null } },
        // INSERT returns no error.
        { result: { data: null, error: null } },
      ],
      creator_profiles: {
        result: { data: { handle: 'maria' }, error: null },
      },
    });
    const r = await toggleFollowWithClient(sb, PROFILE, {
      target_profile_id: OTHER_PROFILE,
    });
    expect(r).toEqual({ ok: true, now_following: true });
    expect(revalidatePath).toHaveBeenCalledWith('/maria');

    const builders = buildersFor(sb, 'creator_follows');
    expect(builders).toHaveLength(2);
    const inserts = builders[1]?.calls.insert ?? [];
    expect(inserts).toHaveLength(1);
    expect(inserts[0]?.[0]).toMatchObject({
      follower_profile_id: PROFILE,
      followee_profile_id: OTHER_PROFILE,
    });
    // No DELETE issued.
    expect(builders[0]?.calls.delete).toEqual([]);
    expect(builders[1]?.calls.delete).toEqual([]);
  });

  it('already following → DELETE and now_following=false', async () => {
    const sb = makeSb({
      creator_follows: [
        // SELECT existing returns the row.
        {
          result: {
            data: { follower_profile_id: PROFILE },
            error: null,
          },
        },
        // DELETE returns no error.
        { result: { data: null, error: null } },
      ],
      creator_profiles: {
        result: { data: { handle: 'maria' }, error: null },
      },
    });
    const r = await toggleFollowWithClient(sb, PROFILE, {
      target_profile_id: OTHER_PROFILE,
    });
    expect(r).toEqual({ ok: true, now_following: false });
    expect(revalidatePath).toHaveBeenCalledWith('/maria');

    const builders = buildersFor(sb, 'creator_follows');
    expect(builders).toHaveLength(2);
    expect(builders[1]?.calls.delete).toHaveLength(1);
    expect(builders[1]?.calls.eq).toContainEqual([
      'follower_profile_id',
      PROFILE,
    ]);
    expect(builders[1]?.calls.eq).toContainEqual([
      'followee_profile_id',
      OTHER_PROFILE,
    ]);
    // No INSERT issued.
    expect(builders[1]?.calls.insert).toEqual([]);
  });

  it('target has no creator_profile (handle null) → still ok, no revalidatePath', async () => {
    const sb = makeSb({
      creator_follows: [
        { result: { data: null, error: null } },
        { result: { data: null, error: null } },
      ],
      creator_profiles: { result: { data: null, error: null } },
    });
    const r = await toggleFollowWithClient(sb, PROFILE, {
      target_profile_id: OTHER_PROFILE,
    });
    expect(r).toEqual({ ok: true, now_following: true });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
