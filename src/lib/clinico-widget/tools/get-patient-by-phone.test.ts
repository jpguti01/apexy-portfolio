import { describe, it, expect } from 'vitest';
import { getPatientByPhone, normalizePhone } from './get-patient-by-phone';
import type { ToolContext } from './types';

function mockSupabase(profileRow: unknown, patientRows: unknown[]) {
  const builders = {
    profiles: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: profileRow, error: null }),
        }),
      }),
    }),
    patients: () => {
      const chain = {
        select: () => chain,
        eq: () => chain,
        order: () => chain,
        limit: () => chain,
        maybeSingle: async () => ({ data: patientRows[0] ?? null, error: null }),
      };
      return chain;
    },
  };
  return {
    from: (table: 'profiles' | 'patients') => builders[table](),
  } as never;
}

describe('normalizePhone', () => {
  it('strip non-digits', () => {
    expect(normalizePhone('(11) 99999-0000')).toBe('+5511999990000');
  });
  it('preserva + internacional', () => {
    expect(normalizePhone('+5511999990000')).toBe('+5511999990000');
  });
  it('rejeita strings vazias', () => {
    expect(normalizePhone('')).toBeNull();
  });
});

describe('getPatientByPhone', () => {
  it('admin acha paciente', async () => {
    const ctx: ToolContext = {
      role: 'admin',
      doctorId: null,
      sessionPatientId: '',
      supabase: mockSupabase(
        { id: 'prof-1', name: 'Maria', phone: '+5511999990000' },
        [{ id: 'pat-1', profile_id: 'prof-1', assigned_doctor_id: 'doc-9' }],
      ),
    };
    const res = await getPatientByPhone({ phone: '11999990000' }, ctx);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data?.patientId).toBe('pat-1');
      expect(res.data?.name).toBe('Maria');
    }
  });

  it('doctor com paciente próprio acha', async () => {
    const ctx: ToolContext = {
      role: 'doctor',
      doctorId: 'doc-9',
      sessionPatientId: '',
      supabase: mockSupabase(
        { id: 'prof-1', name: 'Maria', phone: '+5511999990000' },
        [{ id: 'pat-1', profile_id: 'prof-1', assigned_doctor_id: 'doc-9' }],
      ),
    };
    const res = await getPatientByPhone({ phone: '11999990000' }, ctx);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data?.patientId).toBe('pat-1');
  });

  it('doctor de outro doctor não acha', async () => {
    const ctx: ToolContext = {
      role: 'doctor',
      doctorId: 'doc-OUTRO',
      sessionPatientId: '',
      supabase: mockSupabase(
        { id: 'prof-1', name: 'Maria', phone: '+5511999990000' },
        [], // sem match no filtro de doctor
      ),
    };
    const res = await getPatientByPhone({ phone: '11999990000' }, ctx);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data).toBeNull();
  });

  it('phone que não existe em profiles', async () => {
    const ctx: ToolContext = {
      role: 'admin',
      doctorId: null,
      sessionPatientId: '',
      supabase: mockSupabase(null, []),
    };
    const res = await getPatientByPhone({ phone: '11000000000' }, ctx);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data).toBeNull();
  });
});
