// src/lib/adesao/score.test.ts
import { describe, it, expect } from 'vitest';
import { dailyScore, score30d, streakFromCheckins, type CheckinRow } from './score';

const today = '2026-05-05';
const yesterday = '2026-05-04';
const twoDaysAgo = '2026-05-03';

function row(date: string, opts: Partial<CheckinRow>): CheckinRow {
  return { date, weight_kg: null, sleep_hours: null, trained: null, mood: null, source: 'app', ...opts };
}

describe('dailyScore', () => {
  it('returns 0 for empty checkin', () => {
    expect(dailyScore(row(today, {}))).toBe(0);
  });
  it('returns 1 for check-in only (presence)', () => {
    expect(dailyScore(row(today, { mood: 4 }))).toBe(1);
  });
  it('adds 1 if trained=true', () => {
    expect(dailyScore(row(today, { mood: 4, trained: true }))).toBe(2);
  });
  it('adds 1 if sleep_hours >= 7', () => {
    expect(dailyScore(row(today, { mood: 4, sleep_hours: 7.5 }))).toBe(2);
  });
  it('returns 3 with all three', () => {
    expect(dailyScore(row(today, { mood: 4, trained: true, sleep_hours: 7.2 }))).toBe(3);
  });
  it('does not count sleep < 7', () => {
    expect(dailyScore(row(today, { mood: 4, sleep_hours: 6.9 }))).toBe(1);
  });
});

describe('score30d', () => {
  it('returns 0 with no rows', () => {
    expect(score30d([])).toBe(0);
  });
  it('returns avg / 3 normalized to 0..1', () => {
    const rows = [
      row(today, { mood: 4, trained: true, sleep_hours: 8 }),     // 3
      row(yesterday, { mood: 4 }),                                  // 1
      row(twoDaysAgo, { mood: 4, trained: true }),                  // 2
    ];
    // avg = (3+1+2)/3 = 2; normalized = 2/3 ≈ 0.6667
    expect(score30d(rows)).toBeCloseTo(2 / 3, 4);
  });
});

describe('streakFromCheckins', () => {
  it('returns 0 for empty', () => {
    expect(streakFromCheckins([], today)).toBe(0);
  });
  it('counts consecutive days with score >= 1', () => {
    const rows = [
      row(today, { mood: 4 }),
      row(yesterday, { mood: 4 }),
      row(twoDaysAgo, { mood: 4 }),
    ];
    expect(streakFromCheckins(rows, today)).toBe(3);
  });
  it('breaks streak at first day with score 0', () => {
    const rows = [
      row(today, { mood: 4 }),
      row(yesterday, {}),                  // score 0
      row(twoDaysAgo, { mood: 4 }),
    ];
    expect(streakFromCheckins(rows, today)).toBe(1);
  });
  it('allows missing today if yesterday has score >= 1', () => {
    const rows = [row(yesterday, { mood: 4 })];
    expect(streakFromCheckins(rows, today)).toBe(1);
  });
  it('returns 0 if neither today nor yesterday have score', () => {
    const rows = [row(twoDaysAgo, { mood: 4 })];
    expect(streakFromCheckins(rows, today)).toBe(0);
  });
});
