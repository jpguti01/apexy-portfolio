import { describe, expect, it, vi } from 'vitest';
import { analiseAdesaoRunner } from '../analise-adesao';

function buildMockSupabase(data: {
  patients: Array<{ id: string; profile_id: string; assigned_doctor_id: string }>;
  checkins: Array<{ patient_id: string }>;
}) {
  const fromMock = vi.fn((table: string) => {
    if (table === 'patients') {
      return {
        select: () => ({
          eq: () => Promise.resolve({ data: data.patients }),
        }),
      };
    }
    if (table === 'daily_checkins') {
      return {
        select: () => ({
          in: () => ({
            gte: () => Promise.resolve({ data: data.checkins }),
          }),
        }),
      };
    }
    throw new Error(`unexpected table: ${table}`);
  });
  return { from: fromMock } as unknown as Parameters<typeof analiseAdesaoRunner>[0];
}

describe('analiseAdesaoRunner', () => {
  it('classifica pacientes por volume semanal de check-ins', async () => {
    const sb = buildMockSupabase({
      patients: [
        { id: 'p1', profile_id: 'prof-1', assigned_doctor_id: 'doc-1' },
        { id: 'p2', profile_id: 'prof-2', assigned_doctor_id: 'doc-1' },
        { id: 'p3', profile_id: 'prof-3', assigned_doctor_id: 'doc-1' },
      ],
      checkins: [
        { patient_id: 'p1' },
        { patient_id: 'p1' },
        { patient_id: 'p1' },
        { patient_id: 'p1' },
        { patient_id: 'p1' },
        { patient_id: 'p2' },
        { patient_id: 'p2' },
        { patient_id: 'p2' },
      ],
    });

    const out = await analiseAdesaoRunner(sb, 'doc-1');

    expect(out.stats).toMatchObject({
      totalPatients: 3,
      excellent: 1,
      good: 1,
      low: 0,
      absent: 1,
      adherenceRate: 67,
    });
    expect(out.markdown).toContain('adesão funcional (3+ check-ins)');
    expect(out.markdown).toContain('1 paciente(s) com adesão baixa/ausente');
  });
});
