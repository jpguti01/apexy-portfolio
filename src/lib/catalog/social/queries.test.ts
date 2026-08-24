import { describe, it, expect, vi } from 'vitest';
import {
  listCommentsByContent,
  listFollowingFeed,
  getCreatorByHandle,
  listFollowers,
  listFollowing,
} from './queries';

/**
 * Mocks model the chainable Supabase query builder. Each builder records the
 * filter calls (eq/lt/in/is/or/limit/order) so tests can assert on the SQL
 * shape that would be sent — not just the final result.
 *
 * Keep the mocks minimal: only the surface used by the queries under test.
 */

type Result = { data: unknown; error: unknown };

interface BuilderCalls {
  select: unknown[][];
  eq: unknown[][];
  lt: unknown[][];
  in: unknown[][];
  is: unknown[][];
  or: unknown[][];
  order: unknown[][];
  limit: unknown[][];
  maybeSingle: number;
}

interface MockBuilder {
  calls: BuilderCalls;
  // The thenable surface — a Supabase builder resolves with `{ data, error }`.
  select: (...a: unknown[]) => MockBuilder;
  eq: (...a: unknown[]) => MockBuilder;
  lt: (...a: unknown[]) => MockBuilder;
  in: (...a: unknown[]) => MockBuilder;
  is: (...a: unknown[]) => MockBuilder;
  or: (...a: unknown[]) => MockBuilder;
  order: (...a: unknown[]) => MockBuilder;
  limit: (...a: unknown[]) => MockBuilder;
  maybeSingle: () => Promise<Result>;
  then: <T>(resolve: (v: Result) => T) => Promise<T>;
}

function makeBuilder(result: Result): MockBuilder {
  const calls: BuilderCalls = {
    select: [],
    eq: [],
    lt: [],
    in: [],
    is: [],
    or: [],
    order: [],
    limit: [],
    maybeSingle: 0,
  };
  const builder: MockBuilder = {
    calls,
    select: (...a) => {
      calls.select.push(a);
      return builder;
    },
    eq: (...a) => {
      calls.eq.push(a);
      return builder;
    },
    lt: (...a) => {
      calls.lt.push(a);
      return builder;
    },
    in: (...a) => {
      calls.in.push(a);
      return builder;
    },
    is: (...a) => {
      calls.is.push(a);
      return builder;
    },
    or: (...a) => {
      calls.or.push(a);
      return builder;
    },
    order: (...a) => {
      calls.order.push(a);
      return builder;
    },
    limit: (...a) => {
      calls.limit.push(a);
      return builder;
    },
    maybeSingle: () => {
      calls.maybeSingle += 1;
      return Promise.resolve(result);
    },
    then: (resolve) => Promise.resolve(resolve(result)),
  };
  return builder;
}

interface TableSpec {
  // Either a static result or a function inspecting the call to return per-call results.
  result: Result | ((builder: MockBuilder) => Result);
}

function makeSb(tables: Record<string, TableSpec | TableSpec[]>) {
  // Multi-call tables (e.g. content_items called twice in getCreatorByHandle)
  // are passed as arrays — successive `.from('table')` calls pop the next spec.
  const queues: Record<string, TableSpec[]> = {};
  for (const [k, v] of Object.entries(tables)) {
    queues[k] = Array.isArray(v) ? [...v] : [v];
  }
  const builders: { table: string; builder: MockBuilder }[] = [];

  const sb = {
    from: (t: string) => {
      const spec = queues[t]?.shift();
      if (!spec) {
        const fallback = makeBuilder({ data: [], error: null });
        builders.push({ table: t, builder: fallback });
        return fallback;
      }
      // For function-based specs we need the builder reference up-front;
      // resolve lazily using a proxy-ish trick: build first with placeholder,
      // then patch its terminal handlers.
      let builder: MockBuilder;
      if (typeof spec.result === 'function') {
        const resolver = spec.result;
        builder = makeBuilder({ data: null, error: null });
        const origThen = builder.then;
        const origMaybe = builder.maybeSingle;
        builder.then = (resolve) =>
          Promise.resolve(resolve(resolver(builder)));
        builder.maybeSingle = () => {
          builder.calls.maybeSingle += 1;
          return Promise.resolve(resolver(builder));
        };
        // Silence unused-variable lints by referencing the originals.
        void origThen;
        void origMaybe;
      } else {
        builder = makeBuilder(spec.result);
      }
      builders.push({ table: t, builder });
      return builder;
    },
    __builders: builders,
  } as unknown as Parameters<typeof listCommentsByContent>[0] & {
    __builders: { table: string; builder: MockBuilder }[];
  };
  return sb;
}

function lastBuilderFor(
  sb: ReturnType<typeof makeSb>,
  table: string
): MockBuilder {
  const all = (sb as unknown as { __builders: { table: string; builder: MockBuilder }[] })
    .__builders.filter((b) => b.table === table);
  const last = all[all.length - 1];
  if (!last) throw new Error(`No builder recorded for table ${table}`);
  return last.builder;
}

function buildersFor(
  sb: ReturnType<typeof makeSb>,
  table: string
): MockBuilder[] {
  return (sb as unknown as { __builders: { table: string; builder: MockBuilder }[] })
    .__builders.filter((b) => b.table === table)
    .map((b) => b.builder);
}

// Helper to seed comment rows in the shape the query expects.
function commentRow(opts: {
  id: string;
  body?: string;
  created_at: string;
  hidden_at?: string | null;
  profile_id?: string;
  parent?: string | null;
  authorName?: string;
  handle?: string | null;
}) {
  return {
    id: opts.id,
    body: opts.body ?? 'oi',
    hidden_at: opts.hidden_at ?? null,
    created_at: opts.created_at,
    parent_comment_id: opts.parent ?? null,
    profile_id: opts.profile_id ?? 'p-author',
    author_profile: {
      id: opts.profile_id ?? 'p-author',
      name: opts.authorName ?? 'Autor',
      avatar_url: null,
      creator_profile:
        opts.handle === null
          ? null
          : opts.handle === undefined
            ? { handle: 'autor' }
            : { handle: opts.handle },
    },
  };
}

// ---------- listCommentsByContent ----------

describe('listCommentsByContent', () => {
  it('returns empty + null cursor when no rows', async () => {
    const sb = makeSb({
      content_comments: { result: { data: [], error: null } },
    });
    const r = await listCommentsByContent(sb, { content_id: 'c1' });
    expect(r.comments).toEqual([]);
    expect(r.next_cursor).toBeNull();
  });

  it('orders DESC by created_at and maps author', async () => {
    const rows = [
      commentRow({ id: 'k1', created_at: '2026-04-25T12:00:00Z' }),
      commentRow({ id: 'k2', created_at: '2026-04-25T11:00:00Z' }),
    ];
    const sb = makeSb({
      content_comments: { result: { data: rows, error: null } },
    });
    const r = await listCommentsByContent(sb, { content_id: 'c1' });
    expect(r.comments).toHaveLength(2);
    expect(r.comments[0].id).toBe('k1');
    expect(r.comments[0].author).toEqual({
      profile_id: 'p-author',
      handle: 'autor',
      name: 'Autor',
      avatar_url: null,
    });
    const b = lastBuilderFor(sb, 'content_comments');
    expect(b.calls.order[0]?.[0]).toBe('created_at');
    expect(b.calls.order[0]?.[1]).toMatchObject({ ascending: false });
  });

  it('anonymous viewer: applies hidden_at IS NULL filter', async () => {
    const sb = makeSb({
      content_comments: { result: { data: [], error: null } },
    });
    await listCommentsByContent(sb, { content_id: 'c1' });
    const b = lastBuilderFor(sb, 'content_comments');
    expect(b.calls.is).toContainEqual(['hidden_at', null]);
    expect(b.calls.or).toEqual([]);
  });

  it('authenticated viewer (not creator): uses .or(hidden null OR profile_id eq viewer)', async () => {
    const sb = makeSb({
      content_items: {
        result: { data: { creator_id: 'someone-else' }, error: null },
      },
      content_comments: { result: { data: [], error: null } },
    });
    await listCommentsByContent(sb, {
      content_id: 'c1',
      viewer_profile_id: 'viewer-x',
    });
    const b = lastBuilderFor(sb, 'content_comments');
    expect(b.calls.or[0]?.[0]).toContain('hidden_at.is.null');
    expect(b.calls.or[0]?.[0]).toContain('profile_id.eq.viewer-x');
    // No is(null) filter — `or` already covers anonymous case.
    expect(b.calls.is).toEqual([]);
  });

  it('viewer is the content creator: skips hidden filter entirely (sees all)', async () => {
    const sb = makeSb({
      content_items: {
        result: { data: { creator_id: 'viewer-creator' }, error: null },
      },
      content_comments: { result: { data: [], error: null } },
    });
    await listCommentsByContent(sb, {
      content_id: 'c1',
      viewer_profile_id: 'viewer-creator',
    });
    const b = lastBuilderFor(sb, 'content_comments');
    expect(b.calls.is).toEqual([]);
    expect(b.calls.or).toEqual([]);
  });

  it('cursor: applies .lt(created_at, before_created_at)', async () => {
    const sb = makeSb({
      content_comments: { result: { data: [], error: null } },
    });
    await listCommentsByContent(sb, {
      content_id: 'c1',
      before_created_at: '2026-04-25T10:00:00Z',
    });
    const b = lastBuilderFor(sb, 'content_comments');
    expect(b.calls.lt).toContainEqual([
      'created_at',
      '2026-04-25T10:00:00Z',
    ]);
  });

  it('N+1 results: drops last and returns next_cursor = N-th created_at', async () => {
    // limit=2 → query asks for 3 (limit+1); 3 rows returned → hasMore true.
    const rows = [
      commentRow({ id: 'a', created_at: '2026-04-25T12:00:00Z' }),
      commentRow({ id: 'b', created_at: '2026-04-25T11:00:00Z' }),
      commentRow({ id: 'c', created_at: '2026-04-25T10:00:00Z' }),
    ];
    const sb = makeSb({
      content_comments: { result: { data: rows, error: null } },
    });
    const r = await listCommentsByContent(sb, {
      content_id: 'c1',
      limit: 2,
    });
    expect(r.comments).toHaveLength(2);
    expect(r.comments.map((c) => c.id)).toEqual(['a', 'b']);
    expect(r.next_cursor).toBe('2026-04-25T11:00:00Z');
  });

  it('clamps limit > 100 to 100', async () => {
    const sb = makeSb({
      content_comments: { result: { data: [], error: null } },
    });
    await listCommentsByContent(sb, { content_id: 'c1', limit: 9999 });
    const b = lastBuilderFor(sb, 'content_comments');
    expect(b.calls.limit[0]?.[0]).toBe(101); // 100 + 1
  });

  it('treats limit <= 0 as default (20)', async () => {
    const sb = makeSb({
      content_comments: { result: { data: [], error: null } },
    });
    await listCommentsByContent(sb, { content_id: 'c1', limit: 0 });
    const b = lastBuilderFor(sb, 'content_comments');
    expect(b.calls.limit[0]?.[0]).toBe(21); // 20 + 1
  });
});

// ---------- listFollowingFeed ----------

describe('listFollowingFeed', () => {
  it('user follows nobody: empty list + null cursor (no content_items query)', async () => {
    const sb = makeSb({
      creator_follows: { result: { data: [], error: null } },
    });
    const r = await listFollowingFeed(sb, { follower_profile_id: 'me' });
    expect(r.items).toEqual([]);
    expect(r.next_cursor).toBeNull();
    expect(buildersFor(sb, 'content_items')).toHaveLength(0);
  });

  it('returns items from followees, ordered by published_at DESC', async () => {
    const rows = [
      {
        id: 'i1',
        slug: 's1',
        title: 'A',
        cover_url: null,
        kind: 'recipe',
        published_at: '2026-04-25T12:00:00Z',
      },
      {
        id: 'i2',
        slug: 's2',
        title: 'B',
        cover_url: null,
        kind: 'workout',
        published_at: '2026-04-25T10:00:00Z',
      },
    ];
    const sb = makeSb({
      creator_follows: {
        result: {
          data: [
            { followee_profile_id: 'fa' },
            { followee_profile_id: 'fb' },
            { followee_profile_id: 'fc' },
          ],
          error: null,
        },
      },
      content_items: { result: { data: rows, error: null } },
    });
    const r = await listFollowingFeed(sb, { follower_profile_id: 'me' });
    expect(r.items).toHaveLength(2);
    expect(r.items[0].id).toBe('i1');

    const ci = lastBuilderFor(sb, 'content_items');
    expect(ci.calls.in[0]?.[0]).toBe('creator_id');
    expect(ci.calls.in[0]?.[1]).toEqual(['fa', 'fb', 'fc']);
    expect(ci.calls.eq).toContainEqual(['status', 'published']);
    expect(ci.calls.order[0]?.[0]).toBe('published_at');
    expect(ci.calls.order[0]?.[1]).toMatchObject({ ascending: false });
  });

  it('cursor: applies .lt(published_at, before_published_at)', async () => {
    const sb = makeSb({
      creator_follows: {
        result: {
          data: [{ followee_profile_id: 'fa' }],
          error: null,
        },
      },
      content_items: { result: { data: [], error: null } },
    });
    await listFollowingFeed(sb, {
      follower_profile_id: 'me',
      before_published_at: '2026-04-20T00:00:00Z',
    });
    const ci = lastBuilderFor(sb, 'content_items');
    expect(ci.calls.lt).toContainEqual([
      'published_at',
      '2026-04-20T00:00:00Z',
    ]);
  });

  it('returns next_cursor when N+1 rows', async () => {
    const rows = [
      {
        id: 'a',
        slug: 'a',
        title: 'A',
        cover_url: null,
        kind: 'recipe',
        published_at: '2026-04-25T12:00:00Z',
      },
      {
        id: 'b',
        slug: 'b',
        title: 'B',
        cover_url: null,
        kind: 'recipe',
        published_at: '2026-04-25T11:00:00Z',
      },
      {
        id: 'c',
        slug: 'c',
        title: 'C',
        cover_url: null,
        kind: 'recipe',
        published_at: '2026-04-25T10:00:00Z',
      },
    ];
    const sb = makeSb({
      creator_follows: {
        result: {
          data: [{ followee_profile_id: 'fa' }],
          error: null,
        },
      },
      content_items: { result: { data: rows, error: null } },
    });
    const r = await listFollowingFeed(sb, {
      follower_profile_id: 'me',
      limit: 2,
    });
    expect(r.items).toHaveLength(2);
    expect(r.next_cursor).toBe('2026-04-25T11:00:00Z');
  });
});

// ---------- getCreatorByHandle ----------

describe('getCreatorByHandle', () => {
  it('returns null when handle does not exist', async () => {
    const sb = makeSb({
      creator_profiles: { result: { data: null, error: null } },
    });
    const r = await getCreatorByHandle(sb, 'nao-existe');
    expect(r).toBeNull();
  });

  it('returns full creator with counters and recent_publications', async () => {
    const creatorRow = {
      profile_id: 'p1',
      handle: 'maria',
      bio: 'nutri',
      rank: 'autoridade',
      followers_count: 12,
      following_count: 3,
      profile: { name: 'Maria', avatar_url: 'https://x/y.png' },
    };
    const pubs = [
      {
        id: 'i1',
        slug: 's1',
        title: 'Receita',
        cover_url: null,
        kind: 'recipe',
        published_at: '2026-04-25T12:00:00Z',
      },
      {
        id: 'i2',
        slug: 's2',
        title: 'Treino',
        cover_url: null,
        kind: 'workout',
        published_at: '2026-04-24T12:00:00Z',
      },
    ];
    const sb = makeSb({
      creator_profiles: { result: { data: creatorRow, error: null } },
      content_items: { result: { data: pubs, error: null } },
    });
    const r = await getCreatorByHandle(sb, 'maria');
    expect(r).not.toBeNull();
    expect(r!.handle).toBe('maria');
    expect(r!.name).toBe('Maria');
    expect(r!.rank).toBe('autoridade');
    expect(r!.followers_count).toBe(12);
    expect(r!.following_count).toBe(3);
    expect(r!.recent_publications).toHaveLength(2);
    expect(r!.recent_publications[0].id).toBe('i1');

    const ci = lastBuilderFor(sb, 'content_items');
    expect(ci.calls.eq).toContainEqual(['creator_id', 'p1']);
    expect(ci.calls.eq).toContainEqual(['status', 'published']);
    expect(ci.calls.limit[0]?.[0]).toBe(30);
  });

  it('limits recent_publications to 30 most recent', async () => {
    const sb = makeSb({
      creator_profiles: {
        result: {
          data: {
            profile_id: 'p1',
            handle: 'h',
            bio: null,
            rank: null,
            followers_count: 0,
            following_count: 0,
            profile: { name: 'X', avatar_url: null },
          },
          error: null,
        },
      },
      content_items: { result: { data: [], error: null } },
    });
    await getCreatorByHandle(sb, 'h');
    const ci = lastBuilderFor(sb, 'content_items');
    expect(ci.calls.limit[0]?.[0]).toBe(30);
  });
});

// ---------- listFollowers ----------

describe('listFollowers', () => {
  it('returns empty + null cursor when no rows', async () => {
    const sb = makeSb({
      creator_follows: { result: { data: [], error: null } },
    });
    const r = await listFollowers(sb, { followee_profile_id: 'p1' });
    expect(r.followers).toEqual([]);
    expect(r.next_cursor).toBeNull();
  });

  it('orders DESC by created_at and maps follower side profile + handle', async () => {
    const rows = [
      {
        follower_profile_id: 'pa',
        followee_profile_id: 'p1',
        created_at: '2026-04-25T12:00:00Z',
        follower: {
          id: 'pa',
          name: 'Ana',
          avatar_url: null,
          creator_profile: { handle: 'ana' },
        },
      },
    ];
    const sb = makeSb({
      creator_follows: { result: { data: rows, error: null } },
    });
    const r = await listFollowers(sb, { followee_profile_id: 'p1' });
    expect(r.followers).toHaveLength(1);
    expect(r.followers[0]).toEqual({
      profile_id: 'pa',
      handle: 'ana',
      name: 'Ana',
      avatar_url: null,
      followed_at: '2026-04-25T12:00:00Z',
    });
    const b = lastBuilderFor(sb, 'creator_follows');
    expect(b.calls.eq).toContainEqual(['followee_profile_id', 'p1']);
    expect(b.calls.order[0]?.[0]).toBe('created_at');
    expect(b.calls.order[0]?.[1]).toMatchObject({ ascending: false });
  });

  it('handles follower without creator_profile (handle null)', async () => {
    const rows = [
      {
        follower_profile_id: 'pb',
        followee_profile_id: 'p1',
        created_at: '2026-04-25T12:00:00Z',
        follower: {
          id: 'pb',
          name: 'Beto',
          avatar_url: null,
          creator_profile: null,
        },
      },
    ];
    const sb = makeSb({
      creator_follows: { result: { data: rows, error: null } },
    });
    const r = await listFollowers(sb, { followee_profile_id: 'p1' });
    expect(r.followers[0].handle).toBeNull();
  });

  it('cursor: applies .lt(created_at, before_created_at)', async () => {
    const sb = makeSb({
      creator_follows: { result: { data: [], error: null } },
    });
    await listFollowers(sb, {
      followee_profile_id: 'p1',
      before_created_at: '2026-04-20T00:00:00Z',
    });
    const b = lastBuilderFor(sb, 'creator_follows');
    expect(b.calls.lt).toContainEqual([
      'created_at',
      '2026-04-20T00:00:00Z',
    ]);
  });

  it('N+1 rows: returns next_cursor', async () => {
    const rows = [
      {
        follower_profile_id: 'a',
        followee_profile_id: 'p1',
        created_at: '2026-04-25T12:00:00Z',
        follower: { id: 'a', name: 'A', avatar_url: null, creator_profile: null },
      },
      {
        follower_profile_id: 'b',
        followee_profile_id: 'p1',
        created_at: '2026-04-25T11:00:00Z',
        follower: { id: 'b', name: 'B', avatar_url: null, creator_profile: null },
      },
      {
        follower_profile_id: 'c',
        followee_profile_id: 'p1',
        created_at: '2026-04-25T10:00:00Z',
        follower: { id: 'c', name: 'C', avatar_url: null, creator_profile: null },
      },
    ];
    const sb = makeSb({
      creator_follows: { result: { data: rows, error: null } },
    });
    const r = await listFollowers(sb, {
      followee_profile_id: 'p1',
      limit: 2,
    });
    expect(r.followers).toHaveLength(2);
    expect(r.next_cursor).toBe('2026-04-25T11:00:00Z');
  });
});

// ---------- listFollowing ----------

describe('listFollowing', () => {
  it('returns empty + null cursor when viewer follows nobody', async () => {
    const sb = makeSb({
      creator_follows: { result: { data: [], error: null } },
    });
    const r = await listFollowing(sb, { follower_profile_id: 'me' });
    expect(r.following).toEqual([]);
    expect(r.next_cursor).toBeNull();
  });

  it('orders DESC by created_at and maps followee side', async () => {
    const rows = [
      {
        follower_profile_id: 'me',
        followee_profile_id: 'pf',
        created_at: '2026-04-25T12:00:00Z',
        followee: {
          id: 'pf',
          name: 'Famous',
          avatar_url: null,
          creator_profile: { handle: 'famous' },
        },
      },
    ];
    const sb = makeSb({
      creator_follows: { result: { data: rows, error: null } },
    });
    const r = await listFollowing(sb, { follower_profile_id: 'me' });
    expect(r.following).toHaveLength(1);
    expect(r.following[0]).toEqual({
      profile_id: 'pf',
      handle: 'famous',
      name: 'Famous',
      avatar_url: null,
      followed_at: '2026-04-25T12:00:00Z',
    });
    const b = lastBuilderFor(sb, 'creator_follows');
    expect(b.calls.eq).toContainEqual(['follower_profile_id', 'me']);
    expect(b.calls.order[0]?.[0]).toBe('created_at');
  });

  it('cursor: applies .lt(created_at, before_created_at)', async () => {
    const sb = makeSb({
      creator_follows: { result: { data: [], error: null } },
    });
    await listFollowing(sb, {
      follower_profile_id: 'me',
      before_created_at: '2026-04-20T00:00:00Z',
    });
    const b = lastBuilderFor(sb, 'creator_follows');
    expect(b.calls.lt).toContainEqual([
      'created_at',
      '2026-04-20T00:00:00Z',
    ]);
  });
});

// Suppress lint about unused vi import (kept available for future extensions).
void vi;
