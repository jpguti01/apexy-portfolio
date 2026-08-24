import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * Tests for `POST /api/catalog/comments/hide`. Same mocking strategy as
 * `comments/route.test.ts` — see the comment block there for the rationale.
 */

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

vi.mock('@/lib/feature-flags', () => ({
  isFeatureEnabled: vi.fn(),
}));

vi.mock('@/lib/catalog/social/actions', () => ({
  hideCommentWithClient: vi.fn(),
}));

import { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { isFeatureEnabled } from '@/lib/feature-flags';
import { hideCommentWithClient } from '@/lib/catalog/social/actions';
import { POST } from './route';

const PROFILE = '11111111-1111-4111-8111-111111111111';
const USER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const COMMENT = '44444444-4444-4444-8444-444444444444';

type AuthUser = { id: string } | null;
interface StubOptions {
  user: AuthUser;
  profile: { id: string } | null;
}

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
      throw new Error(`unexpected sb.from('${table}') in test`);
    }),
  };
}

beforeEach(() => {
  vi.mocked(createClient).mockReset();
  vi.mocked(isFeatureEnabled).mockReset();
  vi.mocked(hideCommentWithClient).mockReset();
  vi.mocked(isFeatureEnabled).mockResolvedValue(true);
});

function jsonReq(body: unknown): NextRequest {
  return new NextRequest('http://localhost/api/catalog/comments/hide', {
    method: 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  });
}

describe('POST /api/catalog/comments/hide', () => {
  it('anon caller → 401', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: null, profile: null })
    );
    const res = await POST(jsonReq({ comment_id: COMMENT }));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'unauthorized' });
    expect(hideCommentWithClient).not.toHaveBeenCalled();
  });

  it('flag off → 404', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    vi.mocked(isFeatureEnabled).mockResolvedValue(false);
    const res = await POST(jsonReq({ comment_id: COMMENT }));
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'not_found' });
    expect(hideCommentWithClient).not.toHaveBeenCalled();
  });

  it('not_creator → 403', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    vi.mocked(hideCommentWithClient).mockResolvedValue({
      ok: false,
      reason: 'not_creator',
    });
    const res = await POST(jsonReq({ comment_id: COMMENT }));
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: 'not_creator' });
  });

  it('happy path → 200 { ok: true }', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    vi.mocked(hideCommentWithClient).mockResolvedValue({ ok: true });
    const res = await POST(jsonReq({ comment_id: COMMENT }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    const args = vi.mocked(hideCommentWithClient).mock.calls[0]!;
    expect(args[1]).toBe(PROFILE);
    expect(args[2]).toEqual({ comment_id: COMMENT });
  });

  it('invalid_input → 400', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    vi.mocked(hideCommentWithClient).mockResolvedValue({
      ok: false,
      reason: 'invalid_input',
    });
    const res = await POST(jsonReq({ comment_id: 'not-a-uuid' }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'invalid_input' });
  });

  it('invalid JSON body → 400, action never called', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    const req = new NextRequest('http://localhost/api/catalog/comments/hide', {
      method: 'POST',
      body: '{not json',
      headers: { 'content-type': 'application/json' },
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'invalid_input' });
    expect(hideCommentWithClient).not.toHaveBeenCalled();
  });
});
