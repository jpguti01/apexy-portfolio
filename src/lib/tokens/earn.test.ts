// src/lib/tokens/earn.test.ts
import { describe, it, expect, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { earnTokensWithClient } from './earn';

type Sb = SupabaseClient<Database>;

interface InsertedRow {
  delta: number;
  reason: string;
  [key: string]: unknown;
}

interface MockChain {
  select: ReturnType<typeof vi.fn>;
  eq: ReturnType<typeof vi.fn>;
  gte: ReturnType<typeof vi.fn>;
  gt: ReturnType<typeof vi.fn>;
  insert: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
  maybeSingle: ReturnType<typeof vi.fn>;
  single: ReturnType<typeof vi.fn>;
  then?: (resolve: (value: { count: number; error: null }) => void) => void;
}

// Helper de mock simples — para testes mais rigorosos prefira fixtures Supabase reais.
function buildSb(opts: {
  earned30d?: number;
  flagOn?: boolean;
}) {
  const tx: Array<{ tbl: string; row: InsertedRow }> = [];
  const sb = {
    from: vi.fn((tbl: string): MockChain => {
      const chain: MockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        gte: vi.fn().mockReturnThis(),
        gt: vi.fn().mockReturnThis(),
        insert: vi.fn((row: InsertedRow) => {
          tx.push({ tbl, row });
          return Promise.resolve({ error: null });
        }),
        update: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn(),
        single: vi.fn(),
      };
      // count queries (head:true) resolvem com {count: 0} por default —
      // simulamos via thenable no chain raiz. Aqui simplificamos: o select() volta
      // chainable e o último .eq/.gte resolve a Promise via await — Supabase real
      // resolve a partir do builder; Vitest aceita um objeto thenable.
      chain.then = (resolve: (value: { count: number; error: null }) => void) =>
        resolve({ count: 0, error: null });

      if (tbl === 'patients') {
        chain.maybeSingle = vi.fn().mockResolvedValue({
          data: {
            profile_id: 'profile-1',
            tokens_balance: 10,
            tokens_earned_30d: opts.earned30d ?? 0,
          },
          error: null,
        });
      } else if (tbl === 'feature_flags') {
        const flagOn = opts.flagOn ?? true;
        chain.maybeSingle = vi.fn().mockResolvedValue({
          data: {
            enabled_globally: flagOn,
            rollout_pct: flagOn ? 100 : 0,
            overrides_profile_ids: [],
          },
          error: null,
        });
      }
      return chain;
    }),
  } as unknown as Sb;
  return { txs: tx, sb };
}

describe('earnTokensWithClient', () => {
  it('credits balance for valid action under all caps and emits tokens_earned', async () => {
    const { sb, txs } = buildSb({});
    const r = await earnTokensWithClient(sb, 'p1', 'checkin');
    expect(r.ok).toBe(true);
    expect(r.delta).toBe(1);
    // espera 1 row em token_transactions e UPDATE em patients
    expect(
      txs.find((t) => t.tbl === 'token_transactions' && t.row.delta === 1)
    ).toBeDefined();
    // Telemetria: tokens_earned com props corretos
    const ev = txs.find(
      (t) =>
        t.tbl === 'analytics_events' &&
        (t.row as { event_name?: string }).event_name === 'tokens_earned'
    );
    expect(ev).toBeDefined();
    expect((ev?.row as { props_json?: { reason?: string; delta?: number } }).props_json).toMatchObject({
      reason: 'checkin',
      delta: 1,
    });
  });

  it('blocks when monthly cap exceeded and logs delta=0 + tokens_cap_blocked', async () => {
    const { sb, txs } = buildSb({ earned30d: 200 });
    const r = await earnTokensWithClient(sb, 'p1', 'checkin');
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('monthly_cap');
    // espera audit com delta=0 e reason='monthly_cap_blocked'
    expect(
      txs.find((t) => t.row.delta === 0 && t.row.reason === 'monthly_cap_blocked')
    ).toBeDefined();
    // Telemetria: tokens_cap_blocked emitido
    expect(
      txs.find(
        (t) =>
          t.tbl === 'analytics_events' &&
          (t.row as { event_name?: string }).event_name === 'tokens_cap_blocked'
      )
    ).toBeDefined();
  });

  it('returns feature_disabled when flag is off and no override', async () => {
    const { sb } = buildSb({ flagOn: false });
    const r = await earnTokensWithClient(sb, 'p1', 'checkin');
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('feature_disabled');
  });
});
