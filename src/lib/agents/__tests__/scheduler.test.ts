import { describe, it, expect } from 'vitest';
import { computeNextRunAt } from '../scheduler';

describe('computeNextRunAt', () => {
  it('returns null for on_demand', () => {
    expect(computeNextRunAt({ type: 'on_demand' })).toBeNull();
  });

  it('schedules daily at 7am next weekday from Wednesday 10am', () => {
    // Wed Apr 8 2026 10:00 UTC
    const wed = new Date(2026, 3, 8, 10, 0, 0, 0);
    const next = computeNextRunAt(
      { type: 'daily', time: '07:00', days: [1, 2, 3, 4, 5] },
      wed,
    );
    expect(next).not.toBeNull();
    // Próximo é Thu (4)
    expect(next?.getHours()).toBe(7);
    expect(next?.getMinutes()).toBe(0);
    expect(next?.getDay()).toBe(4); // Thu
  });

  it('skips weekend for weekday-only schedule', () => {
    // Sat Apr 11 2026 09:00
    const sat = new Date(2026, 3, 11, 9, 0, 0, 0);
    const next = computeNextRunAt(
      { type: 'daily', time: '07:00', days: [1, 2, 3, 4, 5] },
      sat,
    );
    // Próximo é Mon (1)
    expect(next?.getDay()).toBe(1);
  });

  it('weekly Monday only goes to next Monday', () => {
    // Fri Apr 10 2026 12:00
    const fri = new Date(2026, 3, 10, 12, 0, 0, 0);
    const next = computeNextRunAt(
      { type: 'weekly', time: '08:00', days: [1] },
      fri,
    );
    expect(next?.getDay()).toBe(1); // Mon
    expect(next?.getHours()).toBe(8);
  });

  it('schedules same day if time still ahead', () => {
    // Mon Apr 6 2026 05:00 — schedule 07:00 weekday
    const mon = new Date(2026, 3, 6, 5, 0, 0, 0);
    const next = computeNextRunAt(
      { type: 'daily', time: '07:00', days: [1, 2, 3, 4, 5] },
      mon,
    );
    expect(next?.getDate()).toBe(6);
    expect(next?.getHours()).toBe(7);
  });
});
