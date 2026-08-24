// src/lib/tokens/balance.test.ts
import { describe, it, expect, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { getBalanceWithClient, recompute30dCapWithClient } from './balance';

type Sb = SupabaseClient<Database>;

const mkSb = (overrides: Record<string, unknown> = {}): Sb => {
  const sb = {
    from: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    gt: vi.fn().mockReturnThis(),
    single: vi.fn(),
    maybeSingle: vi.fn(),
    update: vi.fn().mockReturnThis(),
    ...overrides,
  };
  return sb as unknown as Sb;
};

describe('getBalanceWithClient', () => {
  it('returns balance and earned_30d from patients', async () => {
    const sb = mkSb({
      maybeSingle: vi.fn().mockResolvedValue({
        data: { tokens_balance: 47, tokens_earned_30d: 120, tokens_30d_recalc_at: '2026-04-25T03:00Z' },
        error: null,
      }),
    });
    const result = await getBalanceWithClient(sb, 'patient-1');
    expect(result.balance).toBe(47);
    expect(result.earned_30d).toBe(120);
  });

  it('returns zeros when patient not found', async () => {
    const sb = mkSb({ maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }) });
    const result = await getBalanceWithClient(sb, 'nope');
    expect(result.balance).toBe(0);
    expect(result.earned_30d).toBe(0);
  });
});

describe('recompute30dCapWithClient', () => {
  it('sums positive deltas in last 30 days and updates patients', async () => {
    const eqMock = vi.fn().mockReturnThis();
    const updateMock = vi.fn().mockReturnThis();
    const sb = {
      from: vi.fn((tbl: string) => {
        if (tbl === 'token_transactions') {
          return {
            select: vi.fn().mockReturnThis(),
            eq: eqMock,
            gte: vi.fn().mockReturnThis(),
            // .gt('delta', 0) filtra negativos no DB; o mock retorna o resultado já filtrado
            gt: vi.fn().mockResolvedValue({
              data: [{ delta: 5 }, { delta: 3 }, { delta: 10 }],
              error: null,
            }),
          };
        }
        return { update: updateMock, eq: eqMock };
      }),
    } as unknown as Sb;
    const total = await recompute30dCapWithClient(sb, 'patient-1');
    // soma das deltas > 0: 5+3+10 = 18
    expect(total).toBe(18);
    expect(updateMock).toHaveBeenCalled();
  });
});
