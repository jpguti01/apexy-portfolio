// src/lib/apex-proactive/triggers.test.ts
import { describe, it, expect } from 'vitest';
import { TRIGGERS, isCronTrigger, isEventTrigger } from './triggers';

describe('triggers', () => {
  it('tem as 10 triggers registradas (8 originais + subscription_renewal_due + tier_promoted)', () => {
    expect(Object.keys(TRIGGERS)).toHaveLength(10);
  });

  it('morning_briefing e cron', () => {
    expect(isCronTrigger('morning_briefing')).toBe(true);
  });

  it('bad_checkin_reaction e event-driven', () => {
    expect(isEventTrigger('bad_checkin_reaction')).toBe(true);
  });

  it('weekly_recap roda domingo', () => {
    expect(TRIGGERS.weekly_recap.schedule).toContain('0'); // dia 0 = dom
  });
});
