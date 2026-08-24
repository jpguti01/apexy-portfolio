import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * Tests for `POST /api/catalog/follows`. Same mocking strategy as
 * `comments/route.test.ts` — see the comment block there for the rationale.
 */

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

vi.mock('@/lib/feature-flags', () => ({
  isFeatureEnabled: vi.fn(),
}));

vi.mock('@/lib/catalog/social/actions', () => ({
  toggleFollowWithClient: vi.fn(),
}));

import { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { isFeatureEnabled } from '@/lib/feature-flags';
import { toggleFollowWithClient } from '@/lib/catalog/social/actions';
import { POST } from './route';

const PROFILE = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';
const USER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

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
      if (table === 'patients') {
        // Achievement check after follow — returns null (no patient match)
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
      throw new Error(`unexpected sb.from('${table}') in test`);
    }),
  };
}

beforeEach(() => {
  vi.mocked(createClient).mockReset();
  vi.mocked(isFeatureEnabled).mockReset();
  vi.mocked(toggleFollowWithClient).mockReset();
  vi.mocked(isFeatureEnabled).mockResolvedValue(true);
});

function jsonReq(body: unknown): NextRequest {
  return new NextRequest('http://localhost/api/catalog/follows', {
    method: 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  });
}

describe('POST /api/catalog/follows', () => {
  it('anon caller → 401', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: null, profile: null })
    );
    const res = await POST(jsonReq({ target_profile_id: OTHER }));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'unauthorized' });
    expect(toggleFollowWithClient).not.toHaveBeenCalled();
  });

  it('flag off → 404', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    vi.mocked(isFeatureEnabled).mockResolvedValue(false);
    const res = await POST(jsonReq({ target_profile_id: OTHER }));
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'not_found' });
    expect(toggleFollowWithClient).not.toHaveBeenCalled();
  });

  it('self_follow → 400', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    vi.mocked(toggleFollowWithClient).mockResolvedValue({
      ok: false,
      reason: 'self_follow',
    });
    const res = await POST(jsonReq({ target_profile_id: PROFILE }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'self_follow' });
  });

  it('insert path → 200 { now_following: true }', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    vi.mocked(toggleFollowWithClient).mockResolvedValue({
      ok: true,
      now_following: true,
    });
    const res = await POST(jsonReq({ target_profile_id: OTHER }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ now_following: true });
    const args = vi.mocked(toggleFollowWithClient).mock.calls[0]!;
    expect(args[1]).toBe(PROFILE);
    expect(args[2]).toEqual({ target_profile_id: OTHER });
  });

  it('delete path → 200 { now_following: false }', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    vi.mocked(toggleFollowWithClient).mockResolvedValue({
      ok: true,
      now_following: false,
    });
    const res = await POST(jsonReq({ target_profile_id: OTHER }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ now_following: false });
  });

  it('invalid_input → 400', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    vi.mocked(toggleFollowWithClient).mockResolvedValue({
      ok: false,
      reason: 'invalid_input',
    });
    const res = await POST(jsonReq({ target_profile_id: 'nope' }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'invalid_input' });
  });

  it('invalid JSON body → 400, action never called', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE } })
    );
    const req = new NextRequest('http://localhost/api/catalog/follows', {
      method: 'POST',
      body: '{not json',
      headers: { 'content-type': 'application/json' },
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'invalid_input' });
    expect(toggleFollowWithClient).not.toHaveBeenCalled();
  });
});
