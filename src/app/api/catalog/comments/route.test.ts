import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * Tests for `POST/DELETE /api/catalog/comments`.
 *
 * Strategy: we don't spin up the Next.js runtime. Instead we mock the two
 * collaborators the route depends on at the module boundary:
 *   1. `@/lib/supabase/server::createClient` — returns a stub client whose
 *      `auth.getUser()` and `from('profiles').select(...).eq(...).maybeSingle()`
 *      are configured per test to drive the auth/flag branches.
 *   2. `@/lib/catalog/social/actions` — `createCommentWithClient` /
 *      `deleteCommentWithClient` are spies. We assert *only* on the HTTP
 *      response shape — the actions themselves are covered in
 *      `social/actions.test.ts`.
 *   3. `@/lib/feature-flags::isFeatureEnabled` — a spy that returns
 *      `true` by default and is overridden per-test for the flag-off path.
 *
 * The route handlers receive a `NextRequest`. In jsdom that's just a wrapper
 * over `Request`, so we can construct one directly via `new NextRequest(url, init)`.
 */

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

vi.mock('@/lib/feature-flags', () => ({
  isFeatureEnabled: vi.fn(),
}));

vi.mock('@/lib/catalog/social/actions', () => ({
  createCommentWithClient: vi.fn(),
  deleteCommentWithClient: vi.fn(),
}));

import { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { isFeatureEnabled } from '@/lib/feature-flags';
import {
  createCommentWithClient,
  deleteCommentWithClient,
} from '@/lib/catalog/social/actions';
import { POST, DELETE } from './route';

const PROFILE = '11111111-1111-4111-8111-111111111111';
const USER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const COMMENT = '44444444-4444-4444-8444-444444444444';
const CONTENT = '33333333-3333-4333-8333-333333333333';

type AuthUser = { id: string } | null;

interface StubOptions {
  user: AuthUser;
  profile: { id: string } | null;
}

/**
 * Build a stub Supabase client matching the surface the route uses:
 *  - `auth.getUser()` for the session
 *  - `from('profiles').select(...).eq(...).maybeSingle()` for the
 *    `profile_id` lookup. Other `from()` calls aren't reached because the
 *    action collaborators are mocked.
 */
function makeSb({ user, profile }: StubOptions) {
  return {
    auth: {
      getUser: vi
        .fn()
        .mockResolvedValue({ data: { user }, error: null }),
    },
    from: vi.fn().mockImplementation((table: string) => {
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: vi
                .fn()
                .mockResolvedValue({ data: profile, error: null }),
            }),
          }),
        };
      }
      if (table === 'patients') {
        // Achievement check after comment — returns null (no patient match)
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: vi
                .fn()
                .mockResolvedValue({ data: null, error: null }),
            }),
          }),
        };
      }
      // Routes only call profiles.* and patients.* directly; anything else
      // is a test misconfiguration that we want to surface loudly.
      throw new Error(`unexpected sb.from('${table}') in test`);
    }),
  };
}

beforeEach(() => {
  vi.mocked(createClient).mockReset();
  vi.mocked(isFeatureEnabled).mockReset();
  vi.mocked(createCommentWithClient).mockReset();
  vi.mocked(deleteCommentWithClient).mockReset();
  // Default: flag on.
  vi.mocked(isFeatureEnabled).mockResolvedValue(true);
});

function jsonReq(method: 'POST' | 'DELETE', body: unknown, search = ''): NextRequest {
  const url = `http://localhost/api/catalog/comments${search}`;
  return new NextRequest(url, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  });
}

// ---------- POST ----------

describe('POST /api/catalog/comments', () => {
  it('anon caller → 401', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub is fine for the route's surface
      makeSb({ user: null, profile: null })
    );
    const res = await POST(jsonReq('POST', { content_id: CONTENT, body: 'hi' }));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'unauthorized' });
    expect(createCommentWithClient).not.toHaveBeenCalled();
  });

  it('flag off → 404 (do not leak feature presence)', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    vi.mocked(isFeatureEnabled).mockResolvedValue(false);
    const res = await POST(jsonReq('POST', { content_id: CONTENT, body: 'hi' }));
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'not_found' });
    expect(createCommentWithClient).not.toHaveBeenCalled();
  });

  it('valid input → 201 with { comment_id }', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    vi.mocked(createCommentWithClient).mockResolvedValue({
      ok: true,
      comment_id: COMMENT,
    });
    const res = await POST(jsonReq('POST', { content_id: CONTENT, body: 'hi' }));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ comment_id: COMMENT });
    expect(createCommentWithClient).toHaveBeenCalledTimes(1);
    // The route must pass the resolved profile_id, not the raw user id.
    const args = vi.mocked(createCommentWithClient).mock.calls[0]!;
    expect(args[1]).toBe(PROFILE);
    expect(args[2]).toEqual({ content_id: CONTENT, body: 'hi' });
  });

  it('quota exceeded → 402 with { error, reset_at }', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    const resetAt = '2026-04-26T03:00:00.000Z';
    vi.mocked(createCommentWithClient).mockResolvedValue({
      ok: false,
      reason: 'quota_exceeded',
      reset_at: resetAt,
    });
    const res = await POST(jsonReq('POST', { content_id: CONTENT, body: 'hi' }));
    expect(res.status).toBe(402);
    expect(await res.json()).toEqual({
      error: 'quota_exceeded',
      reset_at: resetAt,
    });
  });

  it('invalid_input → 400', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    vi.mocked(createCommentWithClient).mockResolvedValue({
      ok: false,
      reason: 'invalid_input',
    });
    const res = await POST(jsonReq('POST', { foo: 'bar' }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'invalid_input' });
  });

  it('parent_depth_exceeded → 400', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    vi.mocked(createCommentWithClient).mockResolvedValue({
      ok: false,
      reason: 'parent_depth_exceeded',
    });
    const res = await POST(
      jsonReq('POST', {
        content_id: CONTENT,
        body: 'reply',
        parent_comment_id: COMMENT,
      })
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'parent_depth_exceeded' });
  });

  it('content_not_found → 404', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    vi.mocked(createCommentWithClient).mockResolvedValue({
      ok: false,
      reason: 'content_not_found',
    });
    const res = await POST(jsonReq('POST', { content_id: CONTENT, body: 'hi' }));
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'content_not_found' });
  });

  it('invalid JSON body → 400, action never called', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    const req = new NextRequest('http://localhost/api/catalog/comments', {
      method: 'POST',
      body: '{not json',
      headers: { 'content-type': 'application/json' },
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'invalid_input' });
    expect(createCommentWithClient).not.toHaveBeenCalled();
  });
});

// ---------- DELETE ----------

describe('DELETE /api/catalog/comments', () => {
  it('missing ?id → 400', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    const res = await DELETE(jsonReq('DELETE', undefined));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'invalid_input' });
    expect(deleteCommentWithClient).not.toHaveBeenCalled();
  });

  it('valid id → 200 { ok: true }', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    vi.mocked(deleteCommentWithClient).mockResolvedValue({ ok: true });
    const res = await DELETE(jsonReq('DELETE', undefined, `?id=${COMMENT}`));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    const args = vi.mocked(deleteCommentWithClient).mock.calls[0]!;
    expect(args[1]).toBe(PROFILE);
    expect(args[2]).toBe(COMMENT);
  });

  it('not_owner → 403', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    vi.mocked(deleteCommentWithClient).mockResolvedValue({
      ok: false,
      reason: 'not_owner',
    });
    const res = await DELETE(jsonReq('DELETE', undefined, `?id=${COMMENT}`));
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: 'not_owner' });
  });

  it('comment_not_found → 404', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    vi.mocked(deleteCommentWithClient).mockResolvedValue({
      ok: false,
      reason: 'comment_not_found',
    });
    const res = await DELETE(jsonReq('DELETE', undefined, `?id=${COMMENT}`));
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'comment_not_found' });
  });

  it('anon caller → 401', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: null, profile: null })
    );
    const res = await DELETE(jsonReq('DELETE', undefined, `?id=${COMMENT}`));
    expect(res.status).toBe(401);
    expect(deleteCommentWithClient).not.toHaveBeenCalled();
  });

  it('flag off → 404', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    vi.mocked(isFeatureEnabled).mockResolvedValue(false);
    const res = await DELETE(jsonReq('DELETE', undefined, `?id=${COMMENT}`));
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'not_found' });
  });
});
