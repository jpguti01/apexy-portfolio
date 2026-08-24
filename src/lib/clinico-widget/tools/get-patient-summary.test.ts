import { describe, it, expect } from 'vitest';
import { getPatientSummary } from './get-patient-summary';
import type { ToolContext } from './types';

function mockSupabase(rows: Record<string, unknown>) {
  return {
    from: (table: string) => {
      const data = rows[table];
      const isArrayTable = table === 'payments' || table === 'nutrition_plans' || table === 'appointments';
      const builder: Record<string, unknown> = {
        select: () => builder,
        eq: () => builder,
        gte: () => builder,
        lte: () => builder,
        or: () => builder,
        order: () => builder,
        limit: () => builder,
        maybeSingle: async () => ({ data: Array.isArray(data) ? data[0] ?? null : data ?? null, error: null }),
      };
      // tabelas que retornam array ao final do chain (await direto, sem maybeSingle)
      if (isArrayTable) {
        builder.then = (cb: (r: { data: unknown[]; error: null }) => unknown) =>
          cb({ data: (data as unknown[]) ?? [], error: null });
      }
      return builder;
    },
  } as never;
}

describe('getPatientSummary', () => {
  it('monta summary com plano vigente, próxima consulta e financeiro em dia', async () => {
    const ctx: ToolContext = {
      role: 'admin',
      doctorId: null,
      sessionPatientId: 'pat-1',
      supabase: mockSupabase({
        patients: { id: 'pat-1', birth_date: '1990-01-01', goal: 'cutting', assigned_doctor_id: 'doc-1', profile_id: 'prof-1' },
        profiles: { id: 'prof-1', name: 'Maria' },
        doctors_doctor: { id: 'doc-1', profile_id: 'prof-doc' },
        doctors_profile: { id: 'prof-doc', name: 'Dr. João' },
        nutrition_plans: [{ title: 'Cutting Q2', valid_from: '2026-04-01', valid_until: '2026-06-30' }],
        appointments: [{ id: 'apt-1', date: '2026-05-01', time: '10:00', status: 'confirmed' }],
        payments: [{ status: 'paid' }],
      }),
    };

    const res = await getPatientSummary({ patient_id: 'pat-1' }, ctx);
    expect(res.ok).toBe(true);
    if (res.ok && res.data) {
      expect(res.data.name).toBe('Maria');
      expect(res.data.activePlanTitle).toBe('Cutting Q2');
      expect(res.data.financialStatus).toBe('em_dia');
    }
  });

  it('rejeita patient_id fora da session', async () => {
    const ctx: ToolContext = {
      role: 'admin',
      doctorId: null,
      sessionPatientId: 'pat-1',
      supabase: mockSupabase({}),
    };
    const res = await getPatientSummary({ patient_id: 'pat-OUTRO' }, ctx);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toMatch(/escopo/i);
  });

  it('paciente não encontrado retorna data null', async () => {
    const ctx: ToolContext = {
      role: 'admin',
      doctorId: null,
      sessionPatientId: 'pat-1',
      supabase: mockSupabase({ patients: null }),
    };
    const res = await getPatientSummary({ patient_id: 'pat-1' }, ctx);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data).toBeNull();
  });
});
