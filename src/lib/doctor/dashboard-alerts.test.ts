import { describe, it, expect } from 'vitest';
import {
  computeAttentionItems,
  computeWeeklyAdherence,
  type DashboardData,
} from './dashboard-alerts';

const today = '2026-05-06';

function patient(id: string, name: string, goal: string | null = null) {
  return { id, goal, profiles: { name } };
}

describe('computeAttentionItems', () => {
  it('returns empty when no patients', () => {
    const data: DashboardData = { myPatients: [], recentCheckins: [], plansExpiring: [] };
    expect(computeAttentionItems(data, today)).toEqual([]);
  });

  it('flags patient with no check-in', () => {
    const data: DashboardData = {
      myPatients: [patient('p1', 'João')],
      recentCheckins: [],
      plansExpiring: [],
    };
    const items = computeAttentionItems(data, today);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      patientId: 'p1', patientName: 'João', reason: 'no_checkin',
    });
  });

  it('flags stale checkin (>5 days)', () => {
    const data: DashboardData = {
      myPatients: [patient('p1', 'Ana')],
      recentCheckins: [{ patient_id: 'p1', date: '2026-04-25' }],
      plansExpiring: [],
    };
    const items = computeAttentionItems(data, today);
    expect(items[0]).toMatchObject({ reason: 'stale_checkin' });
    expect(items[0].detail).toMatch(/11 dias/);
  });

  it('does not flag recent checkin (≤5 days)', () => {
    const data: DashboardData = {
      myPatients: [patient('p1', 'Ana')],
      recentCheckins: [{ patient_id: 'p1', date: '2026-05-03' }],
      plansExpiring: [],
    };
    expect(computeAttentionItems(data, today)).toEqual([]);
  });

  it('flags plan expiring soon', () => {
    const data: DashboardData = {
      myPatients: [patient('p1', 'Carlos')],
      recentCheckins: [{ patient_id: 'p1', date: '2026-05-05' }],
      plansExpiring: [
        { patient_id: 'p1', valid_until: '2026-05-10', patients: { profiles: { name: 'Carlos' } } },
      ],
    };
    const items = computeAttentionItems(data, today);
    expect(items.find(i => i.reason === 'plan_expiring')).toMatchObject({
      patientId: 'p1', detail: expect.stringMatching(/plano/i),
    });
  });

  it('does not duplicate patient when both stale and expiring', () => {
    const data: DashboardData = {
      myPatients: [patient('p1', 'Pedro')],
      recentCheckins: [],
      plansExpiring: [
        { patient_id: 'p1', valid_until: '2026-05-10', patients: { profiles: { name: 'Pedro' } } },
      ],
    };
    const items = computeAttentionItems(data, today);
    expect(items).toHaveLength(1);
    expect(items[0].reason).toBe('no_checkin');
  });
});

describe('computeWeeklyAdherence', () => {
  it('returns 0 when no patients', () => {
    const data: DashboardData = { myPatients: [], recentCheckins: [], plansExpiring: [] };
    expect(computeWeeklyAdherence(data, today)).toBe(0);
  });

  it('returns 100 when all patients have recent checkin', () => {
    const data: DashboardData = {
      myPatients: [patient('p1', 'A'), patient('p2', 'B')],
      recentCheckins: [
        { patient_id: 'p1', date: '2026-05-04' },
        { patient_id: 'p2', date: '2026-05-05' },
      ],
      plansExpiring: [],
    };
    expect(computeWeeklyAdherence(data, today)).toBe(100);
  });

  it('returns 50 when half have checkin in last 7d', () => {
    const data: DashboardData = {
      myPatients: [patient('p1', 'A'), patient('p2', 'B')],
      recentCheckins: [{ patient_id: 'p1', date: '2026-05-04' }],
      plansExpiring: [],
    };
    expect(computeWeeklyAdherence(data, today)).toBe(50);
  });

  it('counts only checkins within last 7 days', () => {
    const data: DashboardData = {
      myPatients: [patient('p1', 'A')],
      recentCheckins: [{ patient_id: 'p1', date: '2026-04-25' }],
      plansExpiring: [],
    };
    expect(computeWeeklyAdherence(data, today)).toBe(0);
  });
});
