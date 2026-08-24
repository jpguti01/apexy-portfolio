// src/app/api/cron/tokens-coupon-expiry/route.test.ts
//
// Cobre: 401 sem secret, marcação de used_at em milestone_claims
// expirados não usados, payload do update, contagem retornada.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

import { createClient } from '@/lib/supabase/server';
import { GET } from './route';

const SECRET = 'expiry-cron-secret';

function makeReq(authHeader: string | null = `Bearer ${SECRET}`): Request {
  const headers: Record<string, string> = {};
  if (authHeader !== null) headers['authorization'] = authHeader;
  return new Request('http://localhost/api/cron/tokens-coupon-expiry', {
    method: 'GET',
    headers,
  });
}

interface ClaimRow {
  id: string;
}

interface UpdatePayload {
  used_at: string;
}

interface SbCaptures {
  updates: UpdatePayload[];
}

function makeSb(
  expiredRows: ClaimRow[] | null,
  error: { message: string } | null,
  captures: SbCaptures
) {
  return {
    from: vi.fn().mockImplementation((table: string) => {
      if (table !== 'milestone_claims') {
        throw new Error(`unexpected sb.from('${table}') in test`);
      }
      // Chain: .update(...).lt(...).is(...).select(...)
      return {
        update: vi.fn((payload: UpdatePayload) => {
          captures.updates.push(payload);
          return {
            lt: vi.fn().mockReturnValue({
              is: vi.fn().mockReturnValue({
                select: vi.fn().mockResolvedValue({ data: expiredRows, error }),
              }),
            }),
          };
        }),
      };
    }),
  };
}

beforeEach(() => {
  process.env.CRON_SECRET = SECRET;
  vi.mocked(createClient).mockReset();
});

afterEach(() => {
  delete process.env.CRON_SECRET;
});

describe('GET /api/cron/tokens-coupon-expiry', () => {
  it('rejects without bearer → 401', async () => {
    const res = await GET(makeReq(null));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'unauthorized' });
    expect(createClient).not.toHaveBeenCalled();
  });

  it('rejects with wrong secret → 401', async () => {
    const res = await GET(makeReq('Bearer wrong'));
    expect(res.status).toBe(401);
  });

  it('marks expired claims and returns count', async () => {
    const captures: SbCaptures = { updates: [] };
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb([{ id: 'c1' }, { id: 'c2' }, { id: 'c3' }], null, captures)
    );
    const res = await GET(makeReq());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, expired: 3 });
    expect(captures.updates).toHaveLength(1);
    expect(captures.updates[0]?.used_at).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/
    );
  });

  it('returns expired=0 when nothing to expire', async () => {
    const captures: SbCaptures = { updates: [] };
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb([], null, captures)
    );
    const res = await GET(makeReq());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, expired: 0 });
  });

  it('returns 500 on db error', async () => {
    const captures: SbCaptures = { updates: [] };
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb(null, { message: 'update failed' }, captures)
    );
    const res = await GET(makeReq());
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'update failed' });
  });
});
