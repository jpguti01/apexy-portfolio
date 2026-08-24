// src/lib/tokens/spend.test.ts
import { describe, it, expect, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { spendTokensWithClient } from './spend';

type Sb = SupabaseClient<Database>;

interface AnyInsert {
  [key: string]: unknown;
}

describe('spendTokensWithClient', () => {
  it('debits balance when sufficient and emits telemetry', async () => {
    const txInserts: AnyInsert[] = [];
    const analyticsInserts: AnyInsert[] = [];
    const sb = {
      from: vi.fn((tbl: string) => {
        if (tbl === 'patients') {
          return {
            select: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis(),
            maybeSingle: vi
              .fn()
              .mockResolvedValue({ data: { tokens_balance: 10 }, error: null }),
            update: vi.fn().mockReturnThis(),
          };
        }
        if (tbl === 'token_transactions') {
          return {
            insert: vi.fn((r: AnyInsert) => {
              txInserts.push(r);
              return Promise.resolve({ error: null });
            }),
          };
        }
        if (tbl === 'analytics_events') {
          return {
            insert: vi.fn((r: AnyInsert) => {
              analyticsInserts.push(r);
              return Promise.resolve({ error: null });
            }),
          };
        }
        return {};
      }),
    } as unknown as Sb;
    const r = await spendTokensWithClient(sb, 'p1', 'nutri_msg');
    expect(r.ok).toBe(true);
    expect(r.cost).toBe(1);
    expect(r.balance_after).toBe(9);
    expect(txInserts[0]?.delta).toBe(-1);
    expect(txInserts[0]?.reason).toBe('spend_nutri_msg');
    // Telemetria: tokens_spent emitido
    expect(analyticsInserts.length).toBe(1);
    expect(analyticsInserts[0]?.event_name).toBe('tokens_spent');
    expect(analyticsInserts[0]?.props_json).toMatchObject({
      feature: 'nutri_msg',
      delta: 1,
      balance_after: 9,
    });
  });

  it('refuses when insufficient balance', async () => {
    const sb = {
      from: vi.fn(() => ({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi
          .fn()
          .mockResolvedValue({ data: { tokens_balance: 2 }, error: null }),
      })),
    } as unknown as Sb;
    const r = await spendTokensWithClient(sb, 'p1', 'plan_regen');
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('insufficient');
  });
});
