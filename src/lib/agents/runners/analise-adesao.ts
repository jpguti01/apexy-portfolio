import type { AgentRunner } from './types';

/**
 * Análise de Adesão — relatório semanal de adesão ao plano por paciente.
 * Não cria approvals — é um insight markdown pro doctor revisar.
 */
export const analiseAdesaoRunner: AgentRunner = async (sb, doctorId) => {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 7);

  type PatientRow = {
    id: string;
    profile_id: string;
    assigned_doctor_id: string;
  };

  const sbAny = sb as unknown as {
    from: (t: string) => {
      select: (c: string) => {
        eq: (col: string, val: unknown) => Promise<{ data: PatientRow[] | null }>;
      };
    };
  };
  const { data: patients } = await sbAny
    .from('patients')
    .select('id, profile_id, assigned_doctor_id')
    .eq('assigned_doctor_id', doctorId);

  const rows = patients ?? [];
  if (rows.length === 0) {
    return {
      markdown: '## Análise de Adesão\n\nVocê ainda não tem pacientes atribuídos.',
      stats: { totalPatients: 0 },
    };
  }

  // Pra cada patient, conta check-ins na última semana
  const ids = rows.map((r) => r.id);

  const sbAnyCount = sb as unknown as {
    from: (t: string) => {
      select: (c: string) => {
        in: (col: string, vals: unknown[]) => {
          gte: (col: string, val: unknown) => Promise<{ data: { patient_id: string }[] | null }>;
        };
      };
    };
  };
  const { data: checkinRows } = await sbAnyCount
    .from('daily_checkins')
    .select('patient_id')
    .in('patient_id', ids)
    .gte('date', cutoff.toISOString().slice(0, 10));

  const checkinMap = new Map<string, number>();
  for (const r of checkinRows ?? []) {
    checkinMap.set(r.patient_id, (checkinMap.get(r.patient_id) ?? 0) + 1);
  }

  // Buckets: 5+ = ótimo, 3-4 = bom, 1-2 = baixo, 0 = ausente
  const buckets = { excellent: 0, good: 0, low: 0, absent: 0 };
  const lowAdherence: string[] = [];
  for (const p of rows) {
    const c = checkinMap.get(p.id) ?? 0;
    if (c >= 5) buckets.excellent++;
    else if (c >= 3) buckets.good++;
    else if (c >= 1) {
      buckets.low++;
      lowAdherence.push(p.id);
    } else {
      buckets.absent++;
      lowAdherence.push(p.id);
    }
  }

  const adherenceRate = rows.length > 0
    ? Math.round(((buckets.excellent + buckets.good) / rows.length) * 100)
    : 0;

  return {
    markdown: `## Análise de Adesão — última semana

**${rows.length}** paciente(s) totais · **${adherenceRate}%** com adesão funcional (3+ check-ins).

### Distribuição
- Excelente (5+ check-ins/semana): **${buckets.excellent}**
- Bom (3-4 check-ins): **${buckets.good}**
- Baixo (1-2 check-ins): **${buckets.low}**
- Ausente (0 check-ins): **${buckets.absent}**

${lowAdherence.length > 0 ? `\n### Atenção\n${lowAdherence.length} paciente(s) com adesão baixa/ausente. Considere ativar o agente **Reengajamento** ou ajustar plano na próxima consulta.` : '\n### Todos engajados'}

> Próxima análise em 7 dias. Pra reenviar rascunhos de mensagem, ative o agente **Reengajamento** na Loja de Agentes.`,
    stats: {
      totalPatients: rows.length,
      excellent: buckets.excellent,
      good: buckets.good,
      low: buckets.low,
      absent: buckets.absent,
      adherenceRate,
    },
  };
};
