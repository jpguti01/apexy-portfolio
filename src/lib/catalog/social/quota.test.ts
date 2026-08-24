import { describe, it, expect } from 'vitest';
import {
  checkCommentQuotaWithClient,
  FREE_DAILY_COMMENT_CAP,
} from './quota';

type Tier = 'free' | 'pro' | 'master';

interface MockOpts {
  tier: Tier | null; // null → no patients row (doctor/admin)
  usedToday: number;
}

/**
 * Mirror of the mock pattern in `src/lib/catalog/quota.test.ts`, adapted for
 * the daily window (uses `.lt(...)` as the terminal call instead of `.lte`).
 */
function mockSupabase(opts: MockOpts) {
  const patientRow =
    opts.tier === null ? null : { subscription_tier: opts.tier };

  const patientsBuilder = {
    select: () => patientsBuilder,
    eq: () => patientsBuilder,
    maybeSingle: async () => ({ data: patientRow, error: null }),
  };

  const countPromise = Promise.resolve({ count: opts.usedToday, error: null });
  const countBuilder = {
    select: () => countBuilder,
    eq: () => countBuilder,
    gte: () => countBuilder,
    lt: () => countPromise,
  };

  return {
    from: (table: string) =>
      table === 'patients' ? patientsBuilder : countBuilder,
  } as never;
}

describe('checkCommentQuotaWithClient', () => {
  it('FREE + 0 used: allowed with full remaining', async () => {
    const sb = mockSupabase({ tier: 'free', usedToday: 0 });
    const r = await checkCommentQuotaWithClient(sb, 'profile-1');
    expect(r.allowed).toBe(true);
    expect(r.remaining).toBe(FREE_DAILY_COMMENT_CAP);
    expect(r.used).toBe(0);
    expect(r.tier).toBe('free');
  });

  it('FREE + 5 used: allowed with remaining=5', async () => {
    const sb = mockSupabase({ tier: 'free', usedToday: 5 });
    const r = await checkCommentQuotaWithClient(sb, 'profile-1');
    expect(r.allowed).toBe(true);
    expect(r.remaining).toBe(5);
    expect(r.used).toBe(5);
  });

  it('FREE + exactly at cap (10): denied with remaining=0', async () => {
    const sb = mockSupabase({
      tier: 'free',
      usedToday: FREE_DAILY_COMMENT_CAP,
    });
    const r = await checkCommentQuotaWithClient(sb, 'profile-1');
    expect(r.allowed).toBe(false);
    expect(r.remaining).toBe(0);
    expect(r.used).toBe(FREE_DAILY_COMMENT_CAP);
  });

  it('FREE + cap-1: still allowed (boundary just below cap)', async () => {
    const sb = mockSupabase({
      tier: 'free',
      usedToday: FREE_DAILY_COMMENT_CAP - 1,
    });
    const r = await checkCommentQuotaWithClient(sb, 'profile-1');
    expect(r.allowed).toBe(true);
    expect(r.remaining).toBe(1);
  });

  it('FREE + over cap: denied, remaining clamped to 0', async () => {
    const sb = mockSupabase({ tier: 'free', usedToday: 50 });
    const r = await checkCommentQuotaWithClient(sb, 'profile-1');
    expect(r.allowed).toBe(false);
    expect(r.remaining).toBe(0);
  });

  it('PRO: always allowed with Infinity remaining', async () => {
    const sb = mockSupabase({ tier: 'pro', usedToday: 9999 });
    const r = await checkCommentQuotaWithClient(sb, 'profile-1');
    expect(r.allowed).toBe(true);
    expect(r.remaining).toBe(Infinity);
    expect(r.tier).toBe('pro');
    expect(r.used).toBe(0);
  });

  it('MASTER: always allowed with Infinity remaining', async () => {
    const sb = mockSupabase({ tier: 'master', usedToday: 9999 });
    const r = await checkCommentQuotaWithClient(sb, 'profile-1');
    expect(r.allowed).toBe(true);
    expect(r.remaining).toBe(Infinity);
    expect(r.tier).toBe('master');
  });

  it('profile without a patients row (doctor/admin): unlimited', async () => {
    const sb = mockSupabase({ tier: null, usedToday: 9999 });
    const r = await checkCommentQuotaWithClient(sb, 'profile-doctor');
    expect(r.allowed).toBe(true);
    expect(r.remaining).toBe(Infinity);
    expect(r.used).toBe(0);
    expect(r.tier).toBe('free'); // sentinel default — caller shouldn't gate on it
  });

  it('resetAt is the next UTC midnight', async () => {
    const sb = mockSupabase({ tier: 'free', usedToday: 0 });
    const before = new Date();
    const r = await checkCommentQuotaWithClient(sb, 'profile-1');
    const after = new Date();

    // Reset must be in the future (today < reset)
    expect(r.resetAt.getTime()).toBeGreaterThan(before.getTime());

    // Reset must be at exactly 00:00:00.000 UTC
    expect(r.resetAt.getUTCHours()).toBe(0);
    expect(r.resetAt.getUTCMinutes()).toBe(0);
    expect(r.resetAt.getUTCSeconds()).toBe(0);
    expect(r.resetAt.getUTCMilliseconds()).toBe(0);

    // Reset must be at most 24h ahead of "after"
    const diffMs = r.resetAt.getTime() - after.getTime();
    expect(diffMs).toBeGreaterThan(0);
    expect(diffMs).toBeLessThanOrEqual(24 * 60 * 60 * 1000);
  });
});
