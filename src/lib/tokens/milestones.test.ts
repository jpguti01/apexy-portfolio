// src/lib/tokens/milestones.test.ts
import { describe, it, expect, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { applyRewardWithClient, evaluatePublishingStreakWithClient } from './milestones';

type Sb = SupabaseClient<Database>;

interface UpdatePayload {
  subscription_tier?: string;
  subscription_expires_at?: string;
  subscription_started_at?: string;
}

interface InsertEntry {
  tbl: string;
  row: Record<string, unknown>;
}

describe('applyRewardWithClient', () => {
  it('credits pro_days to a Free patient turning them Pro temporarily', async () => {
    const updates: UpdatePayload[] = [];
    const inserts: InsertEntry[] = [];
    const sb = {
      from: vi.fn((tbl: string) => {
        if (tbl === 'patients') {
          return {
            select: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis(),
            maybeSingle: vi.fn().mockResolvedValue({
              data: { id: 'p1', subscription_tier: 'free', subscription_expires_at: null },
              error: null,
            }),
            update: vi.fn((u: UpdatePayload) => {
              updates.push(u);
              return { eq: vi.fn().mockResolvedValue({ error: null }) };
            }),
          };
        }
        if (tbl === 'milestone_claims') {
          return {
            insert: vi.fn((r: Record<string, unknown>) => {
              inserts.push({ tbl, row: r });
              return Promise.resolve({ error: null });
            }),
          };
        }
        if (tbl === 'subscription_events') {
          return {
            insert: vi.fn((r: Record<string, unknown>) => {
              inserts.push({ tbl, row: r });
              return Promise.resolve({ error: null });
            }),
          };
        }
        return {};
      }),
    } as unknown as Sb;
    const r = await applyRewardWithClient(sb, 'p1', 'four_weeks_publishing', null);
    expect(r.ok).toBe(true);
    expect(updates[0].subscription_tier).toBe('pro');
    expect(
      inserts.find((i) => i.tbl === 'subscription_events' && i.row.reason === 'reward')
    ).toBeDefined();
    expect(
      inserts.find(
        (i) => i.tbl === 'milestone_claims' && i.row.milestone_code === 'four_weeks_publishing'
      )
    ).toBeDefined();
  });

  it('extends subscription_expires_at when patient is already Pro', async () => {
    const updates: UpdatePayload[] = [];
    const future = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
    const sb = {
      from: vi.fn((tbl: string) => {
        if (tbl === 'patients') {
          return {
            select: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis(),
            maybeSingle: vi.fn().mockResolvedValue({
              data: { id: 'p1', subscription_tier: 'pro', subscription_expires_at: future },
              error: null,
            }),
            update: vi.fn((u: UpdatePayload) => {
              updates.push(u);
              return { eq: vi.fn().mockResolvedValue({ error: null }) };
            }),
          };
        }
        return { insert: vi.fn().mockResolvedValue({ error: null }) };
      }),
    } as unknown as Sb;
    await applyRewardWithClient(sb, 'p1', 'one_pro_referral', 'ref-1');
    // 30 dias somados ao future
    const exp = updates[0].subscription_expires_at;
    if (!exp) throw new Error('expected subscription_expires_at to be set');
    const newExp = new Date(exp).getTime();
    const oldExp = new Date(future).getTime();
    expect(newExp - oldExp).toBeCloseTo(30 * 24 * 60 * 60 * 1000, -3);
  });
});

describe('evaluatePublishingStreakWithClient', () => {
  it('returns weeks count >= 4 with each week having 2+ publishes', async () => {
    // mock 4 semanas, cada uma com 2 publicações no last 28 dias
    const now = Date.now();
    const rows: Array<{ created_at: string }> = [];
    for (let w = 0; w < 4; w++) {
      const weekStart = now - w * 7 * 24 * 60 * 60 * 1000 - 24 * 60 * 60 * 1000;
      rows.push({ created_at: new Date(weekStart).toISOString() });
      rows.push({ created_at: new Date(weekStart - 12 * 60 * 60 * 1000).toISOString() });
    }
    const sb = {
      from: vi.fn(() => ({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        gte: vi.fn().mockResolvedValue({ data: rows, error: null }),
        in: vi.fn().mockReturnThis(),
      })),
    } as unknown as Sb;
    const r = await evaluatePublishingStreakWithClient(sb, 'p1');
    expect(r.qualifies).toBe(true);
    expect(r.weeks_count).toBeGreaterThanOrEqual(4);
  });
});
