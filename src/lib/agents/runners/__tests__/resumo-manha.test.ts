import { describe, it, expect, vi } from 'vitest';
import { resumoManhaRunner } from '../resumo-manha';

function buildMockSupabase(data: {
  appointments?: unknown[];
  checkins?: unknown[];
}) {
  // 1ª chamada = appointments, 2ª = daily_checkins (ordem do Promise.all
  // não é determinística mas as queries usam tabelas diferentes, então
  // mockamos por `from()` dispatch).
  const fromMock = vi.fn((table: string) => {
    if (table === 'appointments') {
      return {
        select: () => ({
          eq: () => ({
            eq: () => ({
              order: () => Promise.resolve({ data: data.appointments ?? [], error: null }),
            }),
          }),
        }),
      };
    }
    if (table === 'daily_checkins') {
      return {
        select: () => ({
          eq: () => ({
            gte: () => ({
              order: () => ({
                limit: () => Promise.resolve({ data: data.checkins ?? [], error: null }),
              }),
            }),
          }),
        }),
      };
    }
    throw new Error(`unexpected table: ${table}`);
  });

  return { from: fromMock } as unknown as Parameters<typeof resumoManhaRunner>[0];
}

describe('resumoManhaRunner', () => {
  it('mostra "sem atendimentos" quando agenda vazia', async () => {
    const sb = buildMockSupabase({ appointments: [], checkins: [] });
    const out = await resumoManhaRunner(sb, 'doc-1');
    expect(out.markdown).toContain('sem atendimentos marcados');
    expect(out.markdown).toContain('Check-ins novos (últimas 24h):** nenhum');
    expect(out.stats?.todayAppointments).toBe(0);
    expect(out.stats?.recentCheckins).toBe(0);
  });

  it('lista até 5 atendimentos com horário + nome', async () => {
    const sb = buildMockSupabase({
      appointments: Array.from({ length: 7 }).map((_, i) => ({
        id: `appt-${i}`,
        status: 'confirmed',
        type: 'primeira_consulta',
        available_slots: { date: '2026-05-20', time: `0${8 + i}:00:00` },
        patients: { profiles: { name: `Paciente ${i + 1}` } },
      })),
      checkins: [],
    });
    const out = await resumoManhaRunner(sb, 'doc-1');
    expect(out.markdown).toContain('7 atendimentos');
    expect(out.markdown).toContain('Paciente 1');
    expect(out.markdown).toContain('Paciente 5');
    expect(out.markdown).toContain('+2 no resto do dia');
    expect(out.markdown).not.toContain('Paciente 7');
    expect(out.stats?.todayAppointments).toBe(7);
    expect(out.items).toHaveLength(7);
  });

  it('conta pacientes únicos em check-ins', async () => {
    const sb = buildMockSupabase({
      appointments: [],
      checkins: [
        { id: 'c1', patient_id: 'p1', created_at: '2026-05-20T08:00:00Z' },
        { id: 'c2', patient_id: 'p1', created_at: '2026-05-20T09:00:00Z' },
        { id: 'c3', patient_id: 'p2', created_at: '2026-05-20T10:00:00Z' },
      ],
    });
    const out = await resumoManhaRunner(sb, 'doc-1');
    expect(out.stats?.recentCheckins).toBe(3);
    expect(out.stats?.uniqueCheckinPatients).toBe(2);
    expect(out.markdown).toContain('3 de 2 pacientes');
  });

  it('marca status quando não é confirmed', async () => {
    const sb = buildMockSupabase({
      appointments: [
        {
          id: 'a1',
          status: 'aguardando_pagamento',
          type: 'retorno',
          available_slots: { date: '2026-05-20', time: '14:00:00' },
          patients: { profiles: { name: 'Ana' } },
        },
      ],
      checkins: [],
    });
    const out = await resumoManhaRunner(sb, 'doc-1');
    expect(out.markdown).toContain('14:00 — Ana _(aguardando_pagamento)_');
  });
});
