// src/lib/tokens/progress.test.ts
//
// Cobertura mínima de getMilestoneProgressForPatient:
//   - retorna sempre 4 entries (uma por milestone do catálogo)
//   - counters batem com o resultado dos evaluators sub-jacentes
//   - claim overlay: milestone com claim recebe `unlocked=true`, `pct=100`,
//     `unlocked_at`, `expires_at`, `used_at` quando presentes
//   - pct clamps em [0, 100] mesmo quando current excede target
//   - sem patient row, ainda devolve 4 entries (com counters em 0)

import { describe, it, expect, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { getMilestoneProgressForPatient } from './progress';

type Sb = SupabaseClient<Database>;

interface ClaimRow {
  milestone_code: string;
  claimed_at: string;
  expires_at: string | null;
  used_at: string | null;
}

interface MockOpts {
  profileId?: string | null;
  publishedRows?: Array<{ created_at: string; kind: string }>;
  contentItems?: Array<{ id: string }>;
  saveCounts?: Record<string, number>;
  referrals?: Array<{ id: string; referred_id: string }>;
  referralTier?: Record<string, string>;
  checkinDates?: Record<string, string[]>;
  claims?: ClaimRow[];
}

function buildSb(opts: MockOpts): Sb {
  const {
    profileId = 'profile-1',
    publishedRows = [],
    contentItems = [],
    saveCounts = {},
    referrals = [],
    referralTier = {},
    checkinDates = {},
    claims = [],
  } = opts;

  // O cliente tem APIs encadeadas e ramificadas por tabela. Fica mais simples
  // criar uma factory que devolve o builder certo por nome de tabela.
  const sb = {
    from: vi.fn((tbl: string) => {
      if (tbl === 'patients') {
        // Caller pode chamar:
        //   .from('patients').select('profile_id').eq().maybeSingle()
        //   .from('patients').select('subscription_tier').eq().maybeSingle()
        return {
          select: vi.fn((cols: string) => ({
            eq: vi.fn((_col: string, value: string) => ({
              maybeSingle: vi.fn(() => {
                if (cols.includes('profile_id')) {
                  return Promise.resolve({
                    data: profileId ? { profile_id: profileId } : null,
                    error: null,
                  });
                }
                if (cols.includes('subscription_tier')) {
                  return Promise.resolve({
                    data: { subscription_tier: referralTier[value] ?? 'free' },
                    error: null,
                  });
                }
                return Promise.resolve({ data: null, error: null });
              }),
            })),
          })),
        };
      }

      if (tbl === 'content_items') {
        // 1) evaluatePublishingStreak: select('created_at, kind').eq.in.eq.gte
        // 2) progress: select('id').eq('creator_id').eq('status').in('kind')
        let selectCols = '';
        const builder: Record<string, unknown> = {
          select: vi.fn((cols: string) => {
            selectCols = cols;
            return builder;
          }),
          eq: vi.fn(() => builder),
          in: vi.fn(() => builder),
          gte: vi.fn(() => {
            // path streak
            return Promise.resolve({ data: publishedRows, error: null });
          }),
          // path content_items: o caller termina em .in() — então .in tem
          // que devolver thenable. Fazemos via Symbol.thenable.
          then: undefined,
        };
        // Reimplementa .in para também ser thenable para o segundo caso.
        builder.in = vi.fn(() => {
          if (selectCols.startsWith('id')) {
            return Promise.resolve({ data: contentItems, error: null });
          }
          return builder;
        });
        return builder;
      }

      if (tbl === 'referrals') {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn(function chainedEq(this: unknown, col: string, _v: string) {
            if (col === 'status') {
              // termo final do encadeamento
              return Promise.resolve({ data: referrals, error: null });
            }
            return this;
          }),
        };
      }

      if (tbl === 'daily_checkins') {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn((_col: string, value: string) =>
            Promise.resolve({
              data: (checkinDates[value] ?? []).map((d) => ({ date: d })),
              error: null,
            })
          ),
        };
      }

      if (tbl === 'content_interactions') {
        // Usado dentro de getCleanSaveCount. Para simplicidade, não modelamos
        // o encadeamento real — o teste de progress mocka direto o
        // saveCounts via spy no módulo (ver vi.mock abaixo).
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          gte: vi.fn().mockResolvedValue({ data: [], error: null }),
          limit: vi.fn().mockResolvedValue({ data: [], error: null }),
        };
      }

      if (tbl === 'milestone_claims') {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          order: vi.fn().mockResolvedValue({ data: claims, error: null }),
        };
      }

      return {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
      };
    }),
  } as unknown as Sb;

  // saveCounts é injetado via mock do módulo anti-fraud.
  (
    globalThis as unknown as { __progressTestSaveCounts: Record<string, number> }
  ).__progressTestSaveCounts = saveCounts;
  return sb;
}

vi.mock('./anti-fraud', async () => {
  const actual = await vi.importActual<typeof import('./anti-fraud')>('./anti-fraud');
  return {
    ...actual,
    getCleanSaveCount: vi.fn(async (_sb, pubId: string) => {
      const map = (
        globalThis as unknown as { __progressTestSaveCounts?: Record<string, number> }
      ).__progressTestSaveCounts;
      return map?.[pubId] ?? 0;
    }),
  };
});

describe('getMilestoneProgressForPatient', () => {
  it('returns 4 entries (one per milestone)', async () => {
    const sb = buildSb({});
    const result = await getMilestoneProgressForPatient(sb, 'patient-1');
    expect(result).toHaveLength(4);
    const codes = result.map((r) => r.code).sort();
    expect(codes).toEqual([
      'four_weeks_publishing',
      'one_pro_referral',
      'pub_100_saves',
      'three_active_referrals',
    ]);
  });

  it('returns 4 entries with zeroed counters when patient has no profile', async () => {
    const sb = buildSb({ profileId: null });
    const result = await getMilestoneProgressForPatient(sb, 'patient-1');
    expect(result).toHaveLength(4);
    expect(result.every((r) => r.current === 0)).toBe(true);
    expect(result.every((r) => r.pct === 0)).toBe(true);
    expect(result.every((r) => r.unlocked === false)).toBe(true);
  });

  it('uses publishing-streak count for four_weeks_publishing', async () => {
    // Constrói 4 semanas com 2 publicações cada
    const now = Date.now();
    const rows: Array<{ created_at: string; kind: string }> = [];
    for (let w = 0; w < 4; w++) {
      const weekStart = now - w * 7 * 24 * 60 * 60 * 1000 - 24 * 60 * 60 * 1000;
      rows.push({ created_at: new Date(weekStart).toISOString(), kind: 'recipe' });
      rows.push({
        created_at: new Date(weekStart - 12 * 60 * 60 * 1000).toISOString(),
        kind: 'workout',
      });
    }
    const sb = buildSb({ publishedRows: rows });
    const result = await getMilestoneProgressForPatient(sb, 'patient-1');
    const fourW = result.find((r) => r.code === 'four_weeks_publishing');
    if (!fourW) throw new Error('expected entry');
    expect(fourW.current).toBe(4);
    expect(fourW.target).toBe(4);
    expect(fourW.pct).toBe(100);
  });

  it('uses max clean-save count among publications for pub_100_saves', async () => {
    const sb = buildSb({
      contentItems: [{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }],
      saveCounts: { p1: 12, p2: 47, p3: 5 },
    });
    const result = await getMilestoneProgressForPatient(sb, 'patient-1');
    const sub = result.find((r) => r.code === 'pub_100_saves');
    if (!sub) throw new Error('expected entry');
    expect(sub.current).toBe(47);
    expect(sub.target).toBe(100);
    expect(sub.pct).toBeCloseTo(47, 5);
  });

  it('clamps pct to 100 even when current exceeds target', async () => {
    const sb = buildSb({
      contentItems: [{ id: 'p1' }],
      saveCounts: { p1: 250 },
    });
    const result = await getMilestoneProgressForPatient(sb, 'patient-1');
    const sub = result.find((r) => r.code === 'pub_100_saves');
    if (!sub) throw new Error('expected entry');
    expect(sub.current).toBe(250);
    expect(sub.pct).toBe(100);
  });

  it('counts active and pro referrals separately', async () => {
    // 3 referrals convertidos: 2 ativos (>=7 distinct days), 1 Pro
    const sb = buildSb({
      referrals: [
        { id: 'r1', referred_id: 'p-a' },
        { id: 'r2', referred_id: 'p-b' },
        { id: 'r3', referred_id: 'p-c' },
      ],
      checkinDates: {
        'p-a': [
          '2026-04-01',
          '2026-04-02',
          '2026-04-03',
          '2026-04-04',
          '2026-04-05',
          '2026-04-06',
          '2026-04-07',
        ],
        'p-b': [
          '2026-04-08',
          '2026-04-09',
          '2026-04-10',
          '2026-04-11',
          '2026-04-12',
          '2026-04-13',
          '2026-04-14',
        ],
        'p-c': ['2026-04-01'], // só 1 distinct day → não-ativo
      },
      referralTier: { 'p-a': 'pro', 'p-b': 'free', 'p-c': 'free' },
    });
    const result = await getMilestoneProgressForPatient(sb, 'patient-1');
    const active = result.find((r) => r.code === 'three_active_referrals');
    const pro = result.find((r) => r.code === 'one_pro_referral');
    if (!active || !pro) throw new Error('expected entries');
    expect(active.current).toBe(2);
    expect(active.pct).toBeCloseTo((2 / 3) * 100, 5);
    expect(pro.current).toBe(1);
    expect(pro.pct).toBe(100);
  });

  it('overlays claim data when milestone has been claimed', async () => {
    const claimedAt = '2026-04-10T12:00:00Z';
    const expiresAt = '2026-06-09T12:00:00Z';
    const usedAt = '2026-04-15T08:00:00Z';

    const sb = buildSb({
      claims: [
        {
          milestone_code: 'three_active_referrals',
          claimed_at: claimedAt,
          expires_at: expiresAt,
          used_at: usedAt,
        },
      ],
    });
    const result = await getMilestoneProgressForPatient(sb, 'patient-1');
    const claimed = result.find((r) => r.code === 'three_active_referrals');
    if (!claimed) throw new Error('expected entry');
    expect(claimed.unlocked).toBe(true);
    expect(claimed.pct).toBe(100);
    expect(claimed.unlocked_at).toBe(claimedAt);
    expect(claimed.expires_at).toBe(expiresAt);
    expect(claimed.used_at).toBe(usedAt);
  });

  it('does NOT overlay claim data on milestones without claims', async () => {
    const sb = buildSb({
      claims: [
        {
          milestone_code: 'four_weeks_publishing',
          claimed_at: '2026-04-10T12:00:00Z',
          expires_at: null,
          used_at: null,
        },
      ],
    });
    const result = await getMilestoneProgressForPatient(sb, 'patient-1');
    const claimed = result.find((r) => r.code === 'four_weeks_publishing');
    const notClaimed = result.find((r) => r.code === 'pub_100_saves');
    if (!claimed || !notClaimed) throw new Error('expected entries');
    expect(claimed.unlocked).toBe(true);
    expect(claimed.unlocked_at).toBeDefined();
    expect(notClaimed.unlocked).toBe(false);
    expect(notClaimed.unlocked_at).toBeUndefined();
  });
});
