import { describe, expect, it } from 'vitest';
import { cobrancaEducadaRunner } from '../cobranca-educada';
import { reengajamentoRunner } from '../reengajamento';

type ApprovalRow = {
  id?: string;
  doctor_id: string;
  patient_id: string;
  template_kind: string;
  status: string;
};

type FakeDb = {
  payments?: unknown[];
  patients?: unknown[];
  pendingApprovals?: ApprovalRow[];
  insertedApprovals: Record<string, unknown>[];
};

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 86400000).toISOString();
}

function makeFakeSb(db: FakeDb) {
  return {
    from: (table: string) => {
      if (table === 'payments') {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                lt: () => Promise.resolve({ data: db.payments ?? [] }),
              }),
            }),
          }),
        };
      }

      if (table === 'patients') {
        return {
          select: () => ({
            eq: () => ({
              or: () => Promise.resolve({ data: db.patients ?? [] }),
            }),
          }),
        };
      }

      if (table === 'agent_approvals') {
        return {
          select: () => {
            const filters: Record<string, unknown> = {};
            const chain = {
              eq: (column: string, value: unknown) => {
                filters[column] = value;
                return chain;
              },
              limit: () => Promise.resolve({
                data: (db.pendingApprovals ?? []).filter((row) => (
                  row.doctor_id === filters.doctor_id
                  && row.patient_id === filters.patient_id
                  && row.template_kind === filters.template_kind
                  && row.status === filters.status
                )).slice(0, 1),
              }),
            };
            return chain;
          },
          insert: (payload: Record<string, unknown>) => ({
            select: () => ({
              single: () => {
                db.insertedApprovals.push(payload);
                return Promise.resolve({
                  data: { id: `approval-${db.insertedApprovals.length}` },
                  error: null,
                });
              },
            }),
          }),
        };
      }

      throw new Error(`unexpected table ${table}`);
    },
  } as unknown as Parameters<typeof cobrancaEducadaRunner>[0];
}

describe('premium action runners', () => {
  it('cobrancaEducadaRunner cria approval com run real e valor em reais', async () => {
    const db: FakeDb = {
      insertedApprovals: [],
      payments: [
        {
          id: 'pay-1',
          appointment_id: 'appt-1',
          amount: 150,
          boleto_due_date: daysAgo(5).slice(0, 10),
          created_at: daysAgo(5),
          appointments: {
            patient_id: 'pat-1',
            patients: { id: 'pat-1', profile_id: 'prof-1' },
          },
        },
      ],
    };

    const out = await cobrancaEducadaRunner(makeFakeSb(db), 'doc-1', { agentRunId: 'run-1' });

    expect(out.stats?.draftsCreated).toBe(1);
    expect(db.insertedApprovals).toHaveLength(1);
    expect(db.insertedApprovals[0]).toMatchObject({
      agent_run_id: 'run-1',
      doctor_id: 'doc-1',
      patient_id: 'pat-1',
      template_kind: 'cobranca_educada',
      kind: 'whatsapp_message',
    });
    expect(String(db.insertedApprovals[0].draft_text)).toContain('R$ 150,00');
    expect(String(db.insertedApprovals[0].draft_text)).not.toContain('R$ 1,50');
  });

  it('cobrancaEducadaRunner nao duplica approval pendente do mesmo paciente', async () => {
    const db: FakeDb = {
      insertedApprovals: [],
      pendingApprovals: [
        {
          id: 'approval-open',
          doctor_id: 'doc-1',
          patient_id: 'pat-1',
          template_kind: 'cobranca_educada',
          status: 'pending',
        },
      ],
      payments: [
        {
          id: 'pay-1',
          appointment_id: 'appt-1',
          amount: 150,
          boleto_due_date: daysAgo(5).slice(0, 10),
          created_at: daysAgo(5),
          appointments: {
            patient_id: 'pat-1',
            patients: { id: 'pat-1', profile_id: 'prof-1' },
          },
        },
      ],
    };

    const out = await cobrancaEducadaRunner(makeFakeSb(db), 'doc-1', { agentRunId: 'run-1' });

    expect(out.stats?.draftsCreated).toBe(0);
    expect(out.stats?.skippedDuplicates).toBe(1);
    expect(db.insertedApprovals).toHaveLength(0);
  });

  it('reengajamentoRunner cria approvals para pacientes inativos', async () => {
    const db: FakeDb = {
      insertedApprovals: [],
      patients: [
        { id: 'pat-1', profile_id: 'prof-1', last_checkin_at: daysAgo(20), assigned_doctor_id: 'doc-1' },
        { id: 'pat-2', profile_id: 'prof-2', last_checkin_at: null, assigned_doctor_id: 'doc-1' },
      ],
    };

    const out = await reengajamentoRunner(makeFakeSb(db), 'doc-1', { agentRunId: 'run-2' });

    expect(out.stats?.inactivePatients).toBe(2);
    expect(out.stats?.draftsCreated).toBe(2);
    expect(db.insertedApprovals).toHaveLength(2);
    expect(db.insertedApprovals[0]).toMatchObject({
      agent_run_id: 'run-2',
      template_kind: 'reengajamento',
      kind: 'whatsapp_message',
    });
  });

  it('premium action runners exigem contexto de agent_run real', async () => {
    await expect(cobrancaEducadaRunner(makeFakeSb({ insertedApprovals: [] }), 'doc-1'))
      .rejects.toThrow('agent_run_context_required');
    await expect(reengajamentoRunner(makeFakeSb({ insertedApprovals: [] }), 'doc-1'))
      .rejects.toThrow('agent_run_context_required');
  });
});
