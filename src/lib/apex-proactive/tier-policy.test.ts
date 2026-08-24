// src/lib/apex-proactive/tier-policy.test.ts
import { describe, it, expect } from 'vitest';
import { channelsFor, autonomousAllowed } from './tier-policy';

describe('tier-policy', () => {
  it('Free recebe so in-app em briefing', () => {
    expect(channelsFor('free', 'morning_briefing')).toEqual(['inapp']);
  });

  it('Master recebe in-app + whatsapp em briefing', () => {
    expect(channelsFor('master', 'morning_briefing')).toEqual(['inapp', 'whatsapp']);
  });

  it('Pro recebe whatsapp em trigger event-driven', () => {
    expect(channelsFor('pro', 'missed_checkin_2d')).toEqual(['inapp', 'whatsapp']);
  });

  it('Free recebe email em weekly_recap', () => {
    expect(channelsFor('free', 'weekly_recap')).toEqual(['inapp', 'email']);
  });

  it('Pro recebe in-app + email + whatsapp em weekly_recap', () => {
    expect(channelsFor('pro', 'weekly_recap')).toEqual(['inapp', 'email', 'whatsapp']);
  });

  it('Free nao tem autonomia', () => {
    expect(autonomousAllowed('free')).toBe(false);
  });

  it('Pro e Master tem autonomia', () => {
    expect(autonomousAllowed('pro')).toBe(true);
    expect(autonomousAllowed('master')).toBe(true);
  });
});
