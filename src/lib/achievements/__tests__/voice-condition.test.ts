import { describe, it, expect } from 'vitest';
import { voiceCommandCount } from '../new-conditions';

function makeSb(foodCount: number, checkinCount: number) {
  return {
    from: (table: string) => ({
      select: (_c: string, _o?: { count: string; head: boolean }) => ({
        eq: (_col: string, _val: unknown) => ({
          eq: async (_col2: string, _val2: unknown) => {
            if (table === 'food_logs') return { count: foodCount };
            if (table === 'daily_checkins') return { count: checkinCount };
            return { count: 0 };
          },
        }),
      }),
    }),
  } as never;
}

describe('voiceCommandCount', () => {
  it('passes when sum >= target', async () => {
    const sb = makeSb(3, 2);
    expect(await voiceCommandCount(sb, 'p1', 5)).toBe(true);
  });

  it('fails when sum < target', async () => {
    const sb = makeSb(2, 1);
    expect(await voiceCommandCount(sb, 'p1', 5)).toBe(false);
  });

  it('counts only food_logs when checkin source != voice', async () => {
    const sb = makeSb(7, 0);
    expect(await voiceCommandCount(sb, 'p1', 5)).toBe(true);
  });

  it('passes at exact threshold', async () => {
    const sb = makeSb(3, 2);
    expect(await voiceCommandCount(sb, 'p1', 5)).toBe(true);
  });

  it('zero voice commands fails for any positive target', async () => {
    const sb = makeSb(0, 0);
    expect(await voiceCommandCount(sb, 'p1', 1)).toBe(false);
  });
});
