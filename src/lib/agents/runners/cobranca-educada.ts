import type { AgentRunContext, AgentRunner } from './types';
import { createApproval } from '../approvals';

/**
 * Cobrança Educada: encontra pagamentos vencidos há mais de 2 dias e cria
 * rascunhos de WhatsApp para revisão do especialista. Nunca envia sozinho.
 */
export const cobrancaEducadaRunner: AgentRunner = async (sb, doctorId, context?: AgentRunContext) => {
  if (!context?.agentRunId) {
    throw new Error('agent_run_context_required');
  }

  type OverdueRow = {
    id: string;
    appointment_id: string;
    amount: number;
    boleto_due_date: string | null;
    created_at: string;
    appointments: {
      patient_id: string;
      patients: {
        id: string;
        profile_id: string;
      } | null;
    } | null;
  };

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 2);

  const { data: overdueRows } = await (sb as unknown as {
    from: (t: string) => {
      select: (c: string) => {
        eq: (col: string, val: unknown) => {
          eq: (col: string, val: unknown) => {
            lt: (col: string, val: unknown) => Promise<{ data: OverdueRow[] | null }>;
          };
        };
      };
    };
  })
    .from('payments')
    .select('id, appointment_id, amount, boleto_due_date, created_at, appointments!inner(patient_id, doctor_id, patients!inner(id, profile_id))')
    .eq('status', 'overdue')
    .eq('appointments.doctor_id', doctorId)
    .lt('created_at', cutoff.toISOString());

  const rows = (overdueRows ?? []).filter((row) => row.appointments?.patients?.id);

  if (rows.length === 0) {
    return {
      markdown: '## Cobrança Educada\n\nNenhum pagamento vencido há mais de 2 dias.',
      stats: { overdueCount: 0, draftsCreated: 0 },
    };
  }

  let draftsCreated = 0;
  let skippedDuplicates = 0;
  const errors: string[] = [];

  for (const row of rows) {
    const patientId = row.appointments?.patients?.id;
    if (!patientId) continue;

    const alreadyPending = await hasPendingApproval(sb, {
      doctorId,
      patientId,
      templateKind: 'cobranca_educada',
    });
    if (alreadyPending) {
      skippedDuplicates++;
      continue;
    }

    const dueDate = row.boleto_due_date ?? row.created_at;
    const daysOverdue = Math.max(2, Math.floor((Date.now() - new Date(dueDate).getTime()) / 86400000));
    const draftText = buildCobrancaDraft({
      patientName: '[paciente]',
      amount: row.amount,
      daysOverdue,
    });

    const result = await createApproval(sb, {
      agent_run_id: context.agentRunId,
      doctor_id: doctorId,
      patient_id: patientId,
      template_kind: 'cobranca_educada',
      kind: 'whatsapp_message',
      draft_text: draftText,
      draft_json: { payment_id: row.id, amount: row.amount, days_overdue: daysOverdue },
      context_summary: `Pagamento ${formatBrl(row.amount)} vencido há ${daysOverdue} dias.`,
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
    markdown: `## Cobrança Educada

**${draftsCreated}** rascunho(s) criado(s) para revisão.

${rows.length} paciente(s) com pagamento vencido encontrado(s).${skippedDuplicates > 0 ? `\n\n${skippedDuplicates} já tinham aprovação pendente e foram pulados.` : ''}${errors.length > 0 ? `\n\nAtenção: ${errors.length} erro(s) na criação.` : ''}

Revise em [Aprovações](/aprovacoes).`,
    stats: {
      overdueCount: rows.length,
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

function formatBrl(amount: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(amount);
}

function buildCobrancaDraft(args: {
  patientName: string;
  amount: number;
  daysOverdue: number;
}): string {
  const valor = formatBrl(args.amount);
  return `Oi ${args.patientName}! Tudo bem? Aqui é o Apex falando em nome do seu profissional.

Notei que tem uma cobrança aberta no valor de ${valor} (vencida há ${args.daysOverdue} dias).

Se já pagou e foi só atualização do sistema, pode ignorar esta mensagem.

Se ainda não, qualquer dificuldade me avisa que a gente vê juntos uma forma de regularizar: pode ser parcelamento ou PIX simples.

Tamo junto!`;
}
