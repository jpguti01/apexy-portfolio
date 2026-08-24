// src/app/api/cron/tokens-milestones/route.test.ts
//
// Cobre: 401 sem secret, processamento de pacientes únicos, soma de
// milestones unlocked, resposta JSON. Lib é mockada
// (evaluateMilestonesForPatient testada em milestones.test.ts).

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

vi.mock('@/lib/tokens', () => ({
  evaluateMilestonesForPatient: vi.fn(),
}));

import { createClient } from '@/lib/supabase/server';
import { evaluateMilestonesForPatient } from '@/lib/tokens';
import { GET } from './route';

const SECRET = 'milestones-secret-cafe';

function makeReq(authHeader: string | null = `Bearer ${SECRET}`): Request {
  const headers: Record<string, string> = {};
  if (authHeader !== null) headers['authorization'] = authHeader;
  return new Request('http://localhost/api/cron/tokens-milestones', {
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
  vi.mocked(evaluateMilestonesForPatient).mockReset();
});

afterEach(() => {
  delete process.env.CRON_SECRET;
});

describe('GET /api/cron/tokens-milestones', () => {
  it('rejects without bearer token → 401', async () => {
    const res = await GET(makeReq(null));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'unauthorized' });
    expect(createClient).not.toHaveBeenCalled();
  });

  it('rejects with wrong secret → 401', async () => {
    const res = await GET(makeReq('Bearer not-the-secret'));
    expect(res.status).toBe(401);
  });

  it('sums unlocked milestones across processed patients', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb([{ patient_id: 'p1' }, { patient_id: 'p2' }, { patient_id: 'p2' }])
    );
    vi.mocked(evaluateMilestonesForPatient)
      .mockResolvedValueOnce(['four_weeks_publishing', 'pub_100_saves'])
      .mockResolvedValueOnce(['one_pro_referral']);
    const res = await GET(makeReq());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, processed: 2, unlocked: 3 });
    expect(evaluateMilestonesForPatient).toHaveBeenCalledTimes(2);
  });

  it('returns processed=0, unlocked=0 when no activity', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb([])
    );
    const res = await GET(makeReq());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, processed: 0, unlocked: 0 });
    expect(evaluateMilestonesForPatient).not.toHaveBeenCalled();
  });

  it('returns 500 when query fails', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb(null, { message: 'select failed' })
    );
    const res = await GET(makeReq());
    expect(res.status).toBe(500);
  });
});
