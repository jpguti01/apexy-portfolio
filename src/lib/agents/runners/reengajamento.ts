import type { AgentRunContext, AgentRunner } from './types';
import { createApproval } from '../approvals';

/**
 * Reengajamento: pacientes sem check-in há 14+ dias recebem rascunho de
 * mensagem de retorno gentil. Nunca envia sozinho; cria aprovação pendente.
 */
export const reengajamentoRunner: AgentRunner = async (sb, doctorId, context?: AgentRunContext) => {
  if (!context?.agentRunId) {
    throw new Error('agent_run_context_required');
  }

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 14);

  type PatientRow = {
    id: string;
    profile_id: string;
    last_checkin_at: string | null;
    assigned_doctor_id: string;
  };

  const { data: patients } = await (sb as unknown as {
    from: (t: string) => {
      select: (c: string) => {
        eq: (col: string, val: unknown) => {
          or: (q: string) => Promise<{ data: PatientRow[] | null }>;
        };
      };
    };
  })
    .from('patients')
    .select('id, profile_id, last_checkin_at, assigned_doctor_id')
    .eq('assigned_doctor_id', doctorId)
    .or(`last_checkin_at.is.null,last_checkin_at.lt.${cutoff.toISOString()}`);

  const rows = patients ?? [];

  if (rows.length === 0) {
    return {
      markdown: '## Reengajamento\n\nTodos os pacientes tiveram check-in nos últimos 14 dias.',
      stats: { inactivePatients: 0, draftsCreated: 0 },
    };
  }

  let draftsCreated = 0;
  let skippedDuplicates = 0;
  const errors: string[] = [];

  for (const patient of rows) {
    const alreadyPending = await hasPendingApproval(sb, {
      doctorId,
      patientId: patient.id,
      templateKind: 'reengajamento',
    });
    if (alreadyPending) {
      skippedDuplicates++;
      continue;
    }

    const daysInactive = patient.last_checkin_at
      ? Math.floor((Date.now() - new Date(patient.last_checkin_at).getTime()) / 86400000)
      : 99;

    const result = await createApproval(sb, {
      agent_run_id: context.agentRunId,
      doctor_id: doctorId,
      patient_id: patient.id,
      template_kind: 'reengajamento',
      kind: 'whatsapp_message',
      draft_text: buildReengajamentoDraft({ daysInactive }),
      draft_json: { days_inactive: daysInactive },
      context_summary: `${daysInactive} dias sem check-in.`,
    });

    if ('error' in result) {
      errors.push(result.error);
    } else {
      draftsCreated++;
    }
  }

  if (draftsCreated === 0 && rows.length > skippedDuplicates && errors.length > 0) {
    throw new Error(`approval_create_failed:${errors.slice(0, 3).join('|')}`);
  }

  return {
    markdown: `## Reengajamento

**${draftsCreated}** rascunho(s) criado(s) para revisão.

${rows.length} paciente(s) sem check-in há 14+ dias.${skippedDuplicates > 0 ? `\n\n${skippedDuplicates} já tinham aprovação pendente e foram pulados.` : ''}${errors.length > 0 ? `\n\nAtenção: ${errors.length} erro(s) na criação.` : ''}

Revise em [Aprovações](/aprovacoes).`,
    stats: {
      inactivePatients: rows.length,
      draftsCreated,
      skippedDuplicates,
      errors: errors.length,
    },
  };
};

async function hasPendingApproval(
  sb: Parameters<AgentRunner>[0],
  args: { doctorId: string; patientId: string; templateKind: string },
): Promise<boolean> {
  const { data } = await (sb as unknown as {
    from: (t: string) => {
      select: (c: string) => {
        eq: (col: string, val: unknown) => {
          eq: (col: string, val: unknown) => {
            eq: (col: string, val: unknown) => {
              eq: (col: string, val: unknown) => {
                limit: (n: number) => Promise<{ data: Array<{ id: string }> | null }>;
              };
            };
          };
        };
      };
    };
  })
    .from('agent_approvals')
    .select('id')
    .eq('doctor_id', args.doctorId)
    .eq('patient_id', args.patientId)
    .eq('template_kind', args.templateKind)
    .eq('status', 'pending')
    .limit(1);

  return (data?.length ?? 0) > 0;
}

function buildReengajamentoDraft(args: { daysInactive: number }): string {
  return `Oi! Estou passando para ver como você está.

Faz ${args.daysInactive} dias que não vejo check-in seu por aqui. Está tudo bem?

Se está em um momento corrido, sem pressão. Mas se quiser ajustar algo no plano, me chama que a gente acerta.

Lembra: o resultado vem da consistência, não da perfeição. Cada check-in ajuda a entender o que está funcionando.

Volta para o app quando puder.`;
}
