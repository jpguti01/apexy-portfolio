import { describe, expect, it } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { listAgentsDue } from '../run';

type DueRow = {
  id: string;
  doctor_id: string;
  template_kind: string;
  next_run_at: string | null;
  agent_templates?: { default_schedule: Record<string, unknown> } | Array<{ default_schedule: Record<string, unknown> }>;
};

function mockSupabase(rows: DueRow[]): SupabaseClient<Database> {
  return {
    from: () => ({
      select: () => ({
        eq: () => ({
          in: () => Promise.resolve({ data: rows }),
        }),
      }),
    }),
  } as unknown as SupabaseClient<Database>;
}

describe('listAgentsDue', () => {
  it('inclui agentes agendados vencidos e ignora on-demand mesmo com next_run_at nulo', async () => {
    const now = new Date('2026-08-13T12:00:00.000Z');
    const rows: DueRow[] = [
      {
        id: 'agent-null-scheduled',
        doctor_id: 'doc-1',
        template_kind: 'resumo_manha',
        next_run_at: null,
        agent_templates: { default_schedule: { type: 'daily', time: '07:00', days: [1, 2, 3, 4, 5] } },
      },
      {
        id: 'agent-past-scheduled',
        doctor_id: 'doc-1',
        template_kind: 'analise_adesao',
        next_run_at: '2026-08-13T08:00:00.000Z',
        agent_templates: [{ default_schedule: { type: 'weekly', time: '08:00', days: [4] } }],
      },
      {
        id: 'agent-future-scheduled',
        doctor_id: 'doc-1',
        template_kind: 'lembrete_retorno',
        next_run_at: '2026-08-13T18:00:00.000Z',
        agent_templates: { default_schedule: { type: 'daily', time: '08:00', days: [1, 2, 3, 4, 5] } },
      },
      {
        id: 'agent-on-demand',
        doctor_id: 'doc-1',
        template_kind: 'rascunho_plano',
        next_run_at: null,
        agent_templates: { default_schedule: { type: 'on_demand' } },
      },
    ];

    const due = await listAgentsDue(mockSupabase(rows), now);

    expect(due.map((item) => item.doctorAgentId)).toEqual([
      'agent-null-scheduled',
      'agent-past-scheduled',
    ]);
    expect(due.some((item) => item.templateKind === 'rascunho_plano')).toBe(false);
  });
});
