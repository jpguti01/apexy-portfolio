import { describe, it, expect } from 'vitest';
import { checkAddToPlanQuota, FREE_MONTHLY_ADD_CAP } from './quota';

type Tier = 'free' | 'pro' | 'master';

function mockSupabase(opts: { tier: Tier; usedThisMonth: number }) {
  const patientRow = { id: 'p1', subscription_tier: opts.tier };

  const patientsBuilder = {
    select: () => patientsBuilder,
    eq: () => patientsBuilder,
    maybeSingle: async () => ({ data: patientRow, error: null }),
  };

  const countPromise = Promise.resolve({ count: opts.usedThisMonth, error: null });
  const countBuilder = {
    select: () => countBuilder,
    eq: () => countBuilder,
    gte: () => countBuilder,
    lte: () => countPromise,
  };

  return {
    from: (table: string) => (table === 'patients' ? patientsBuilder : countBuilder),
  } as never;
}

describe('checkAddToPlanQuota', () => {
  it('pro: always allowed with Infinity remaining', async () => {
    const sb = mockSupabase({ tier: 'pro', usedThisMonth: 100 });
    const r = await checkAddToPlanQuota(sb, 'p1');
    expect(r.allowed).toBe(true);
    expect(r.remaining).toBe(Infinity);
    expect(r.tier).toBe('pro');
  });

  it('master: always allowed', async () => {
    const sb = mockSupabase({ tier: 'master', usedThisMonth: 100 });
    expect((await checkAddToPlanQuota(sb, 'p1')).allowed).toBe(true);
  });

  it('free + 0 used: allowed, remaining=cap', async () => {
    const sb = mockSupabase({ tier: 'free', usedThisMonth: 0 });
    const r = await checkAddToPlanQuota(sb, 'p1');
    expect(r.allowed).toBe(true);
    expect(r.remaining).toBe(FREE_MONTHLY_ADD_CAP);
    expect(r.used).toBe(0);
  });

  it('free + cap reached: denied with remaining 0', async () => {
    const sb = mockSupabase({ tier: 'free', usedThisMonth: FREE_MONTHLY_ADD_CAP });
    const r = await checkAddToPlanQuota(sb, 'p1');
    expect(r.allowed).toBe(false);
    expect(r.remaining).toBe(0);
    expect(r.resetAt).toBeInstanceOf(Date);
  });

  it('free + over cap: denied', async () => {
    const sb = mockSupabase({ tier: 'free', usedThisMonth: 10 });
    const r = await checkAddToPlanQuota(sb, 'p1');
    expect(r.allowed).toBe(false);
    expect(r.remaining).toBe(0);
  });

  it('resetAt is first day of next UTC month', async () => {
    const sb = mockSupabase({ tier: 'free', usedThisMonth: 0 });
    const r = await checkAddToPlanQuota(sb, 'p1');
    expect(r.resetAt.getUTCDate()).toBe(1);
    expect(r.resetAt.getUTCHours()).toBe(0);
  });
});
