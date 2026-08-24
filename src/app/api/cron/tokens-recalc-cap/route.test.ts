// src/app/api/cron/tokens-recalc-cap/route.test.ts
//
// Cobre: 401 sem CRON_SECRET, processamento de pacientes únicos,
// resposta JSON. Lib é mockada (recompute30dCapWithClient testada
// em balance.test.ts).

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

vi.mock('@/lib/tokens', () => ({
  recompute30dCapWithClient: vi.fn(),
}));

vi.mock('@/lib/trust/recalc', () => ({
  recalcAllDoctors: vi.fn(),
}));

import { createClient } from '@/lib/supabase/server';
import { recompute30dCapWithClient } from '@/lib/tokens';
import { recalcAllDoctors } from '@/lib/trust/recalc';
import { GET } from './route';

const TRUST_STATS_EMPTY = {
  processed: 0,
  upgraded: 0,
  downgraded: 0,
  unchanged: 0,
  errors: [],
};

const SECRET = 'test-cron-secret-deadbeef';

function makeReq(authHeader: string | null = `Bearer ${SECRET}`): Request {
  const headers: Record<string, string> = {};
  if (authHeader !== null) headers['authorization'] = authHeader;
  return new Request('http://localhost/api/cron/tokens-recalc-cap', {
    method: 'GET',
    headers,
  });
}

interface TxRow {
  patient_id: string;
}

function makeSb(rows: TxRow[] | null, error: { message: string } | null = null) {
  return {
    from: vi.fn().mockImplementation((table: string) => {
      if (table !== 'token_transactions') {
        throw new Error(`unexpected sb.from('${table}') in test`);
      }
      return {
        select: () => ({
          gte: vi.fn().mockResolvedValue({ data: rows, error }),
        }),
      };
    }),
  };
}

beforeEach(() => {
  process.env.CRON_SECRET = SECRET;
  vi.mocked(createClient).mockReset();
  vi.mocked(recompute30dCapWithClient).mockReset();
  vi.mocked(recompute30dCapWithClient).mockResolvedValue(0);
  vi.mocked(recalcAllDoctors).mockReset();
  vi.mocked(recalcAllDoctors).mockResolvedValue(TRUST_STATS_EMPTY);
});

afterEach(() => {
  delete process.env.CRON_SECRET;
});

describe('GET /api/cron/tokens-recalc-cap', () => {
  it('rejects without bearer token → 401', async () => {
    const res = await GET(makeReq(null));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'unauthorized' });
    expect(createClient).not.toHaveBeenCalled();
  });

  it('rejects with wrong secret → 401', async () => {
    const res = await GET(makeReq('Bearer wrong-secret'));
    expect(res.status).toBe(401);
    expect(createClient).not.toHaveBeenCalled();
  });

  it('processes unique patients only and returns count', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb([{ patient_id: 'p1' }, { patient_id: 'p2' }, { patient_id: 'p1' }])
    );
    const res = await GET(makeReq());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, tokens_processed: 2, trust: TRUST_STATS_EMPTY, enrich: { error: 'missing supabase service env' } });
    expect(recompute30dCapWithClient).toHaveBeenCalledTimes(2);
    const calls = vi.mocked(recompute30dCapWithClient).mock.calls;
    const patientIds = calls.map((c) => c[1]).sort();
    expect(patientIds).toEqual(['p1', 'p2']);
  });

  it('returns processed=0 when no transactions in last 24h', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb([])
    );
    const res = await GET(makeReq());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, tokens_processed: 0, trust: TRUST_STATS_EMPTY, enrich: { error: 'missing supabase service env' } });
    expect(recompute30dCapWithClient).not.toHaveBeenCalled();
  });

  it('returns 500 when query fails', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb(null, { message: 'db down' })
    );
    const res = await GET(makeReq());
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'db down' });
  });
});
