import type { AgentRunner } from './types';

/**
 * Lembrete de Retorno: sinaliza planos nutricionais vencidos ou vencendo nos
 * próximos 7 dias para o especialista retomar acompanhamento.
 */
export const lembreteRetornoRunner: AgentRunner = async (sb, doctorId) => {
  const today = new Date().toISOString().slice(0, 10);
  const in7Days = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const { data: plansDue } = await sb
    .from('nutrition_plans')
    .select(
      'id, title, valid_until, patient_id, patients!inner ( profiles!inner (name) )',
    )
    .eq('doctor_id', doctorId)
    .not('valid_until', 'is', null)
    .lte('valid_until', in7Days)
    .order('valid_until', { ascending: true });

  const items = plansDue ?? [];
  const overdue = items.filter((plan) => plan.valid_until && plan.valid_until < today).length;
  const upcoming = items.length - overdue;

  const lines: string[] = [];
  lines.push(`## Lembrete de Retorno - ${today}`);
  lines.push('');

  if (items.length === 0) {
    lines.push('Nenhum plano nutricional vencido ou vencendo nos próximos 7 dias.');
    lines.push('');
    lines.push('_Sem ações sugeridas por enquanto._');
  } else {
    lines.push(`**${items.length} paciente${items.length === 1 ? '' : 's'} com retorno para priorizar:**`);
    lines.push('');
    lines.push(`- Vencidos: **${overdue}**`);
    lines.push(`- Vencendo em até 7 dias: **${upcoming}**`);
    lines.push('');

    for (const plan of items.slice(0, 10)) {
      const patient = Array.isArray(plan.patients) ? plan.patients[0] : plan.patients;
      const profile = patient ? (Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles) : null;
      const name = profile?.name ?? 'Paciente';
      const due = plan.valid_until ?? '-';
      const planTitle = plan.title ?? 'Plano nutricional';
      const status = due < today ? 'vencido' : 'vence';
      lines.push(`- **${name}** - ${planTitle} (${status} em ${due})`);
    }

    if (items.length > 10) {
      lines.push(`- _(+${items.length - 10} pacientes adicionais)_`);
    }
    lines.push('');
    lines.push('_Considere agendar retorno, revisar evolução e renovar o plano._');
  }

  return {
    markdown: lines.join('\n'),
    stats: {
      patientsWithPlanExpiring: items.length,
      overduePlans: overdue,
      upcomingPlans: upcoming,
    },
    items: items.map((plan) => {
      const patient = Array.isArray(plan.patients) ? plan.patients[0] : plan.patients;
      const profile = patient ? (Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles) : null;
      return {
        planId: plan.id,
        patientId: plan.patient_id,
        patientName: profile?.name ?? null,
        title: plan.title,
        validUntil: plan.valid_until,
        status: plan.valid_until && plan.valid_until < today ? 'overdue' : 'upcoming',
      };
    }),
  };
};
