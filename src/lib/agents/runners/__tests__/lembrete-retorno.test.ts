import { describe, it, expect, vi } from 'vitest';
import { lembreteRetornoRunner } from '../lembrete-retorno';

function buildMockSupabase(plans: unknown[]) {
  const fromMock = vi.fn(() => ({
    select: () => ({
      eq: () => ({
        not: () => ({
          lte: () => ({
            order: () => Promise.resolve({ data: plans, error: null }),
          }),
        }),
      }),
    }),
  }));
  return { from: fromMock } as unknown as Parameters<typeof lembreteRetornoRunner>[0];
}

describe('lembreteRetornoRunner', () => {
  it('mostra mensagem vazia quando nenhum plano esta vencido ou vencendo', async () => {
    const sb = buildMockSupabase([]);
    const out = await lembreteRetornoRunner(sb, 'doc-1');
    expect(out.markdown).toContain('Nenhum plano nutricional vencido ou vencendo');
    expect(out.markdown).toContain('Sem ações sugeridas');
    expect(out.stats?.patientsWithPlanExpiring).toBe(0);
  });

  it('lista ate 10 planos + agrupa o resto', async () => {
    const plans = Array.from({ length: 12 }).map((_, i) => ({
      id: `plan-${i}`,
      title: `Plano ${i + 1}`,
      valid_until: '2999-01-01',
      patient_id: `pat-${i}`,
      patients: { profiles: { name: `Paciente ${i + 1}` } },
    }));
    const sb = buildMockSupabase(plans);
    const out = await lembreteRetornoRunner(sb, 'doc-1');
    expect(out.markdown).toContain('12 pacientes com retorno para priorizar');
    expect(out.markdown).toContain('Paciente 1');
    expect(out.markdown).toContain('Paciente 10');
    expect(out.markdown).toContain('+2 pacientes adicionais');
    expect(out.markdown).not.toContain('Paciente 12');
    expect(out.stats?.patientsWithPlanExpiring).toBe(12);
    expect(out.items).toHaveLength(12);
  });

  it('formata 1 paciente em singular', async () => {
    const sb = buildMockSupabase([
      {
        id: 'plan-1',
        title: 'Hipertrofia',
        valid_until: '2999-01-01',
        patient_id: 'p1',
        patients: { profiles: { name: 'Bruno' } },
      },
    ]);
    const out = await lembreteRetornoRunner(sb, 'doc-1');
    expect(out.markdown).toContain('1 paciente com retorno para priorizar');
    expect(out.markdown).toContain('Bruno');
    expect(out.markdown).toContain('Hipertrofia');
    expect(out.markdown).toContain('em 2999-01-01');
  });

  it('inclui planos vencidos, nao apenas proximos 7 dias', async () => {
    const sb = buildMockSupabase([
      {
        id: 'plan-overdue',
        title: 'Plano antigo',
        valid_until: '2020-01-01',
        patient_id: 'p-old',
        patients: { profiles: { name: 'Carla' } },
      },
    ]);
    const out = await lembreteRetornoRunner(sb, 'doc-1');
    expect(out.markdown).toContain('Carla');
    expect(out.markdown).toContain('vencido em 2020-01-01');
    expect(out.stats?.overduePlans).toBe(1);
    expect(out.items?.[0]).toMatchObject({ status: 'overdue' });
  });
});
