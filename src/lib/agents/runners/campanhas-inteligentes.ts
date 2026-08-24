import type { AgentRunContext, AgentRunner } from './types';
import { createAgentReportApproval } from './reporting';

type PatientRow = {
  id: string;
  profile_id: string;
  nutrition_goal: string | null;
  subscription_tier: string;
  profiles?: { name: string | null } | Array<{ name: string | null }> | null;
};

type CheckinRow = {
  patient_id: string;
  date: string;
  followed_plan: boolean | null;
};

type PlanRow = {
  patient_id: string;
  valid_until: string | null;
};

type BlogRow = {
  id: string;
  title: string;
  status: string;
  published_at: string | null;
  view_count: number;
};

type CampaignSuggestion = {
  id: string;
  title: string;
  objective: string;
  audienceCount: number;
  segmentLabel: string;
  suggestedCopy: string;
  nextStep: string;
};

export const campanhasInteligentesRunner: AgentRunner = async (sb, doctorId, context?: AgentRunContext) => {
  const now = new Date();
  const since14 = daysAgo(now, 14).toISOString().slice(0, 10);
  const in10 = daysAhead(now, 10).toISOString().slice(0, 10);

  const [patientsRes, plansRes, postsRes] = await Promise.all([
    (sb as unknown as PatientQueryClient)
      .from('patients')
      .select('id, profile_id, nutrition_goal, subscription_tier, profiles!inner(name)')
      .eq('assigned_doctor_id', doctorId),
    (sb as unknown as PlanQueryClient)
      .from('nutrition_plans')
      .select('patient_id, valid_until')
      .eq('doctor_id', doctorId)
      .not('valid_until', 'is', null)
      .lte('valid_until', in10),
    (sb as unknown as BlogQueryClient)
      .from('doctor_blog_posts')
      .select('id, title, status, published_at, view_count')
      .eq('doctor_id', doctorId)
      .order('created_at', { ascending: false })
      .limit(5),
  ]);

  const patients = patientsRes.data ?? [];
  if (patients.length === 0) {
    return {
      markdown: '## Campanhas Inteligentes\n\nNenhum paciente atribuido para segmentar ainda.',
      stats: { totalPatients: 0, campaigns: 0, draftsCreated: 0 },
      items: [],
    };
  }

  const patientIds = patients.map((patient) => patient.id);
  const checkinsRes = await (sb as unknown as CheckinQueryClient)
    .from('daily_checkins')
    .select('patient_id, date, followed_plan')
    .in('patient_id', patientIds)
    .gte('date', since14);

  const checkins = checkinsRes.data ?? [];
  const plansDueSet = new Set((plansRes.data ?? []).map((plan) => plan.patient_id));
  const checkinMap = new Map<string, number>();
  const followedMap = new Map<string, number>();
  for (const checkin of checkins) {
    checkinMap.set(checkin.patient_id, (checkinMap.get(checkin.patient_id) ?? 0) + 1);
    if (checkin.followed_plan === true) {
      followedMap.set(checkin.patient_id, (followedMap.get(checkin.patient_id) ?? 0) + 1);
    }
  }

  const active = patients.filter((patient) => (checkinMap.get(patient.id) ?? 0) >= 5);
  const warm = patients.filter((patient) => {
    const c = checkinMap.get(patient.id) ?? 0;
    return c >= 1 && c <= 2;
  });
  const inactive = patients.filter((patient) => (checkinMap.get(patient.id) ?? 0) === 0);
  const due = patients.filter((patient) => plansDueSet.has(patient.id));
  const strongAdherence = patients.filter((patient) => (followedMap.get(patient.id) ?? 0) >= 4);
  const recentPosts = (postsRes.data ?? []).filter((post) => post.status === 'published' && post.published_at);
  const campaigns = buildCampaigns({
    activeCount: active.length,
    warmCount: warm.length,
    inactiveCount: inactive.length,
    dueCount: due.length,
    strongAdherenceCount: strongAdherence.length,
    recentPosts,
  });

  const markdown = renderCampaignsMarkdown(campaigns, patients.length);
  const approvalStatus = context?.agentRunId && campaigns.length > 0
    ? await createAgentReportApproval(sb, {
        agentRunId: context.agentRunId,
        doctorId,
        templateKind: 'campanhas_inteligentes',
        markdown,
        contextSummary: `${campaigns.length} campanha(s) sugerida(s) com segmentacao da carteira.`,
        payload: { campaigns },
      })
    : null;

  if (approvalStatus && typeof approvalStatus === 'object' && 'error' in approvalStatus) {
    throw new Error(`campaign_report_failed:${approvalStatus.error}`);
  }

  return {
    markdown,
    stats: {
      totalPatients: patients.length,
      campaigns: campaigns.length,
      draftsCreated: approvalStatus === 'created' ? 1 : 0,
      skippedDuplicates: approvalStatus === 'duplicate' ? 1 : 0,
      activePatients: active.length,
      warmPatients: warm.length,
      inactivePatients: inactive.length,
      duePatients: due.length,
    },
    items: campaigns.map((campaign) => ({ ...campaign })),
  };
};

function buildCampaigns(args: {
  activeCount: number;
  warmCount: number;
  inactiveCount: number;
  dueCount: number;
  strongAdherenceCount: number;
  recentPosts: BlogRow[];
}): CampaignSuggestion[] {
  const campaigns: CampaignSuggestion[] = [];

  if (args.dueCount > 0) {
    campaigns.push({
      id: 'retorno-preventivo',
      title: 'Retorno preventivo para planos vencendo',
      objective: 'Aumentar renovacao e reduzir abandono no fim do ciclo.',
      audienceCount: args.dueCount,
      segmentLabel: 'Pacientes com plano vencido ou vencendo em ate 10 dias',
      suggestedCopy: 'Seu ciclo esta chegando no ponto ideal de revisao. Quer que eu separe um horario para ajustarmos o plano antes de perder ritmo?',
      nextStep: 'Enviar rascunho por WhatsApp depois de revisar horarios disponiveis.',
    });
  }

  if (args.inactiveCount > 0) {
    campaigns.push({
      id: 'reativacao-leve',
      title: 'Reativacao leve de quem sumiu',
      objective: 'Trazer pacientes de volta sem tom de cobranca.',
      audienceCount: args.inactiveCount,
      segmentLabel: 'Pacientes sem check-in nos ultimos 14 dias',
      suggestedCopy: 'Passei para ver como voce esta. Se a rotina apertou, a gente simplifica o plano e retoma do jeito possivel.',
      nextStep: 'Priorizar quem ja teve adesao no mes anterior.',
    });
  }

  if (args.activeCount > 0) {
    campaigns.push({
      id: 'upgrade-acompanhamento',
      title: 'Upgrade para acompanhamento',
      objective: 'Converter alta adesao em plano recorrente.',
      audienceCount: args.activeCount,
      segmentLabel: 'Pacientes com 5+ check-ins em 14 dias',
      suggestedCopy: 'Sua consistencia esta boa. Podemos usar esse momento para subir o nivel do acompanhamento e ajustar detalhes semanalmente.',
      nextStep: 'Oferecer pacote mensal ou retorno com meta fechada.',
    });
  }

  if (args.strongAdherenceCount >= 2) {
    campaigns.push({
      id: 'pedido-review',
      title: 'Pedido inteligente de review',
      objective: 'Gerar prova social no Marketplace com pacientes engajados.',
      audienceCount: args.strongAdherenceCount,
      segmentLabel: 'Pacientes com alta adesao ao plano',
      suggestedCopy: 'Fico feliz com sua evolucao. Se fizer sentido para voce, sua avaliacao ajuda outras pessoas a encontrarem um acompanhamento serio.',
      nextStep: 'Enviar apenas para pacientes com consentimento e relacao ativa.',
    });
  }

  if (args.recentPosts.length === 0 && (args.warmCount > 0 || args.activeCount > 0)) {
    campaigns.push({
      id: 'conteudo-educativo',
      title: 'Conteudo educativo para nutrir demanda',
      objective: 'Manter vitrine ativa e apoiar conversao futura.',
      audienceCount: args.warmCount + args.activeCount,
      segmentLabel: 'Pacientes ativos ou mornos que podem engajar com conteudo',
      suggestedCopy: 'Tema sugerido: como manter o plano em dias corridos sem jogar tudo fora.',
      nextStep: 'Transformar em post do Marketplace e compartilhar nos canais do especialista.',
    });
  }

  return campaigns.slice(0, 5);
}

function renderCampaignsMarkdown(campaigns: CampaignSuggestion[], totalPatients: number): string {
  const lines = ['## Campanhas Inteligentes', '', `Carteira segmentada: **${totalPatients}** paciente(s).`, ''];

  if (campaigns.length === 0) {
    lines.push('Nenhuma campanha com sinal forte neste ciclo.');
    lines.push('');
    lines.push('A automacao segue monitorando retorno, inatividade, adesao e oportunidade de review.');
    return lines.join('\n');
  }

  lines.push(`**${campaigns.length} campanha(s) sugerida(s):**`);
  lines.push('');
  for (const campaign of campaigns) {
    lines.push(`### ${campaign.title}`);
    lines.push(`- Publico: **${campaign.audienceCount}** (${campaign.segmentLabel})`);
    lines.push(`- Objetivo: ${campaign.objective}`);
    lines.push(`- Rascunho: "${campaign.suggestedCopy}"`);
    lines.push(`- Proximo passo: ${campaign.nextStep}`);
    lines.push('');
  }
  lines.push('Tudo deve ser revisado pelo especialista antes de virar mensagem ou post.');
  return lines.join('\n');
}

function daysAgo(from: Date, days: number) {
  return new Date(from.getTime() - days * 86_400_000);
}

function daysAhead(from: Date, days: number) {
  return new Date(from.getTime() + days * 86_400_000);
}

type PatientQueryClient = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (column: string, value: unknown) => Promise<{ data: PatientRow[] | null }>;
    };
  };
};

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

type BlogQueryClient = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (column: string, value: unknown) => {
        order: (column: string, options: { ascending: boolean }) => {
          limit: (count: number) => Promise<{ data: BlogRow[] | null }>;
        };
      };
    };
  };
};
