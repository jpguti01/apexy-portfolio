import type { AgentRunContext, AgentRunner } from './types';
import { createAgentReportApproval } from './reporting';

type PatientRow = {
  id: string;
  profile_id: string;
  subscription_tier: string;
  nutrition_goal: string | null;
  target_date: string | null;
  current_weight_kg: number | null;
  target_weight_kg: number | null;
  profiles?: { name: string | null } | Array<{ name: string | null }> | null;
};

type CheckinRow = {
  patient_id: string;
  date: string;
  followed_plan: boolean | null;
  trained: boolean | null;
};

type PlanRow = {
  id: string;
  patient_id: string;
  title: string | null;
  valid_until: string | null;
};

type AppointmentRow = {
  id: string;
  patient_id: string;
  status: string;
  created_at: string;
};

type Opportunity = {
  patientId: string;
  patientName: string;
  kind: 'renewal' | 'upgrade' | 'return' | 'package';
  score: number;
  reason: string;
  suggestedAction: string;
};

export const radarOportunidadeRunner: AgentRunner = async (sb, doctorId, context?: AgentRunContext) => {
  const now = new Date();
  const since14 = daysAgo(now, 14).toISOString().slice(0, 10);
  const since30 = daysAgo(now, 30).toISOString().slice(0, 10);
  const since90Iso = daysAgo(now, 90).toISOString();
  const in14 = daysAhead(now, 14).toISOString().slice(0, 10);

  const sbAny = sb as unknown as {
    from: (table: string) => {
      select: (columns: string) => {
        eq: (column: string, value: unknown) => unknown;
        in: (column: string, values: unknown[]) => unknown;
      };
    };
  };

  const { data: patientsData } = await (sbAny
    .from('patients')
    .select('id, profile_id, subscription_tier, nutrition_goal, target_date, current_weight_kg, target_weight_kg, profiles!inner(name)')
    .eq('assigned_doctor_id', doctorId) as Promise<{ data: PatientRow[] | null }>);

  const patients = patientsData ?? [];
  if (patients.length === 0) {
    return {
      markdown: '## Radar de Oportunidade\n\nNenhum paciente atribuido para analisar ainda.',
      stats: { totalPatients: 0, opportunities: 0, draftsCreated: 0 },
      items: [],
    };
  }

  const patientIds = patients.map((patient) => patient.id);
  const [checkinsRes, plansRes, apptsRes] = await Promise.all([
    (sb as unknown as CheckinQueryClient)
      .from('daily_checkins')
      .select('patient_id, date, followed_plan, trained')
      .in('patient_id', patientIds)
      .gte('date', since30),
    (sb as unknown as PlanQueryClient)
      .from('nutrition_plans')
      .select('id, patient_id, title, valid_until')
      .eq('doctor_id', doctorId)
      .not('valid_until', 'is', null)
      .lte('valid_until', in14),
    (sb as unknown as AppointmentQueryClient)
      .from('appointments')
      .select('id, patient_id, status, created_at')
      .eq('doctor_id', doctorId)
      .gte('created_at', since90Iso),
  ]);

  const checkins = checkinsRes.data ?? [];
  const plans = plansRes.data ?? [];
  const appts = apptsRes.data ?? [];
  const checkins14 = new Map<string, number>();
  const checkins30 = new Map<string, number>();
  const followed14 = new Map<string, number>();
  const appts90 = new Map<string, number>();
  const plansDue = new Map<string, PlanRow[]>();

  for (const checkin of checkins) {
    checkins30.set(checkin.patient_id, (checkins30.get(checkin.patient_id) ?? 0) + 1);
    if (checkin.date >= since14) {
      checkins14.set(checkin.patient_id, (checkins14.get(checkin.patient_id) ?? 0) + 1);
      if (checkin.followed_plan === true) {
        followed14.set(checkin.patient_id, (followed14.get(checkin.patient_id) ?? 0) + 1);
      }
    }
  }

  for (const appointment of appts) {
    if (appointment.status === 'cancelled') continue;
    appts90.set(appointment.patient_id, (appts90.get(appointment.patient_id) ?? 0) + 1);
  }

  for (const plan of plans) {
    const bucket = plansDue.get(plan.patient_id) ?? [];
    bucket.push(plan);
    plansDue.set(plan.patient_id, bucket);
  }

  const opportunities = patients
    .flatMap((patient) => buildPatientOpportunities(patient, {
      checkins14: checkins14.get(patient.id) ?? 0,
      checkins30: checkins30.get(patient.id) ?? 0,
      followed14: followed14.get(patient.id) ?? 0,
      appts90: appts90.get(patient.id) ?? 0,
      plansDue: plansDue.get(patient.id) ?? [],
      today: now.toISOString().slice(0, 10),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);

  const markdown = renderRadarMarkdown(opportunities, patients.length);
  const approvalStatus = context?.agentRunId && opportunities.length > 0
    ? await createAgentReportApproval(sb, {
        agentRunId: context.agentRunId,
        doctorId,
        templateKind: 'radar_oportunidade',
        markdown,
        contextSummary: `${opportunities.length} oportunidade(s) priorizada(s) na carteira.`,
        payload: { opportunities },
      })
    : null;

  if (approvalStatus && typeof approvalStatus === 'object' && 'error' in approvalStatus) {
    throw new Error(`radar_report_failed:${approvalStatus.error}`);
  }

  return {
    markdown,
    stats: {
      totalPatients: patients.length,
      opportunities: opportunities.length,
      draftsCreated: approvalStatus === 'created' ? 1 : 0,
      skippedDuplicates: approvalStatus === 'duplicate' ? 1 : 0,
      renewal: opportunities.filter((item) => item.kind === 'renewal').length,
      upgrade: opportunities.filter((item) => item.kind === 'upgrade').length,
      return: opportunities.filter((item) => item.kind === 'return').length,
      package: opportunities.filter((item) => item.kind === 'package').length,
    },
    items: opportunities.map((item) => ({ ...item })),
  };
};

type PatientSignals = {
  checkins14: number;
  checkins30: number;
  followed14: number;
  appts90: number;
  plansDue: PlanRow[];
  today: string;
};

function buildPatientOpportunities(patient: PatientRow, signals: PatientSignals): Opportunity[] {
  const name = patientName(patient);
  const out: Opportunity[] = [];
  const activeTier = (patient.subscription_tier ?? 'free').toLowerCase();
  const nextPlan = signals.plansDue[0] ?? null;

  if (nextPlan?.valid_until) {
    const overdue = nextPlan.valid_until < signals.today;
    out.push({
      patientId: patient.id,
      patientName: name,
      kind: 'renewal',
      score: overdue ? 96 : 88,
      reason: `${nextPlan.title ?? 'Plano'} ${overdue ? 'venceu' : 'vence'} em ${nextPlan.valid_until}.`,
      suggestedAction: overdue
        ? 'Chamar para retorno e renovar plano antes de perder continuidade.'
        : 'Oferecer retorno preventivo com revisao de progresso.',
    });
  }

  if ((activeTier === 'free' || activeTier === 'starter') && signals.checkins14 >= 5) {
    out.push({
      patientId: patient.id,
      patientName: name,
      kind: 'upgrade',
      score: 82 + Math.min(8, signals.followed14),
      reason: `${signals.checkins14} check-ins em 14 dias e alto sinal de compromisso.`,
      suggestedAction: 'Sugerir pacote de acompanhamento com mais revisoes e prioridade.',
    });
  }

  if (signals.checkins14 === 0 && signals.checkins30 > 0) {
    out.push({
      patientId: patient.id,
      patientName: name,
      kind: 'return',
      score: 78,
      reason: `Teve ${signals.checkins30} check-in(s) no mes, mas zerou nos ultimos 14 dias.`,
      suggestedAction: 'Enviar retomada curta com pergunta simples e sem cobranca emocional.',
    });
  }

  if (signals.appts90 >= 2 && signals.checkins14 >= 3 && !nextPlan) {
    out.push({
      patientId: patient.id,
      patientName: name,
      kind: 'package',
      score: 72 + Math.min(10, signals.appts90),
      reason: `${signals.appts90} consulta(s) recentes e adesao suficiente para continuidade.`,
      suggestedAction: 'Oferecer pacote de retorno ou plano mensal com meta fechada.',
    });
  }

  return out;
}

function renderRadarMarkdown(opportunities: Opportunity[], totalPatients: number): string {
  const lines = ['## Radar de Oportunidade', '', `Carteira analisada: **${totalPatients}** paciente(s).`, ''];

  if (opportunities.length === 0) {
    lines.push('Nenhuma oportunidade forte encontrada neste ciclo.');
    lines.push('');
    lines.push('A esteira segue monitorando retorno, upgrade, pacote e risco de abandono.');
    return lines.join('\n');
  }

  lines.push(`**${opportunities.length} oportunidade(s) priorizada(s):**`);
  lines.push('');
  for (const item of opportunities.slice(0, 8)) {
    lines.push(`- **${item.patientName}** (${labelOpportunity(item.kind)}, score ${item.score}): ${item.reason}`);
    lines.push(`  - Proximo passo: ${item.suggestedAction}`);
  }
  if (opportunities.length > 8) {
    lines.push(`- _(+${opportunities.length - 8} oportunidades adicionais no payload do agente)_`);
  }
  lines.push('');
  lines.push('Revise antes de abordar. O radar sugere a acao, o especialista decide o tom e o momento.');
  return lines.join('\n');
}

function labelOpportunity(kind: Opportunity['kind']): string {
  if (kind === 'renewal') return 'retorno/renovacao';
  if (kind === 'upgrade') return 'upgrade';
  if (kind === 'return') return 'retomada';
  return 'pacote';
}

function patientName(patient: PatientRow): string {
  const profile = Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles;
  return profile?.name ?? 'Paciente';
}

function daysAgo(from: Date, days: number) {
  return new Date(from.getTime() - days * 86_400_000);
}

function daysAhead(from: Date, days: number) {
  return new Date(from.getTime() + days * 86_400_000);
}

type CheckinQueryClient = {
  from: (table: string) => {
    select: (columns: string) => {
      in: (column: string, values: unknown[]) => {
        gte: (column: string, value: unknown) => Promise<{ data: CheckinRow[] | null }>;
      };
    };
  };
};

type PlanQueryClient = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (column: string, value: unknown) => {
        not: (column: string, operator: string, value: unknown) => {
          lte: (column: string, value: unknown) => Promise<{ data: PlanRow[] | null }>;
        };
      };
    };
  };
};

type AppointmentQueryClient = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (column: string, value: unknown) => {
        gte: (column: string, value: unknown) => Promise<{ data: AppointmentRow[] | null }>;
      };
    };
  };
};
