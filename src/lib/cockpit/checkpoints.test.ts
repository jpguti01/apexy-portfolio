// src/lib/cockpit/checkpoints.test.ts
import { describe, it, expect } from 'vitest';
import { unionUpcoming, type AppointmentLite, type LabExamLite, type MilestoneLite } from './checkpoints';

const A = (overrides: Partial<AppointmentLite>): AppointmentLite => ({
  id: 'a1', type: 'retorno', status: 'confirmed',
  slot: { date: '2026-05-10', time: '14:00:00' },
  ...overrides,
});
const E = (overrides: Partial<LabExamLite>): LabExamLite => ({
  id: 'e1', exam_type: 'bloodwork', exam_date: '2026-05-15', status: 'scheduled',
  ...overrides,
});
const M = (overrides: Partial<MilestoneLite>): MilestoneLite => ({
  id: 'm1', title: 'Avaliação 12 sem', kind: 'avaliacao',
  due_date: '2026-05-20', completed_at: null,
  ...overrides,
});

describe('unionUpcoming', () => {
  it('returns empty for all empty inputs', () => {
    expect(unionUpcoming([], [], [])).toEqual([]);
  });

  it('orders by date ascending', () => {
    const out = unionUpcoming([A({})], [E({})], [M({})]);
    expect(out.map(c => c.date)).toEqual(['2026-05-10', '2026-05-15', '2026-05-20']);
  });

  it('maps appointment.type to badge', () => {
    const out = unionUpcoming([A({ type: 'primeira_consulta' })], [], []);
    expect(out[0]).toMatchObject({ kind: 'consulta_1a', title: '1ª Consulta' });
  });

  it('skips lab_exams with status != scheduled', () => {
    const out = unionUpcoming([], [E({ status: 'completed' })], []);
    expect(out).toEqual([]);
  });

  it('skips milestones already completed', () => {
    const out = unionUpcoming([], [], [M({ completed_at: '2026-05-01T00:00:00Z' })]);
    expect(out).toEqual([]);
  });

  it('respects limit', () => {
    const apps = Array.from({ length: 10 }, (_, i) =>
      A({ id: `a${i}`, slot: { date: `2026-05-${10 + i}`, time: '14:00:00' } })
    );
    expect(unionUpcoming(apps, [], [], 3)).toHaveLength(3);
  });
});
