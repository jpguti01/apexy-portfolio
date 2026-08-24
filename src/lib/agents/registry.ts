import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { effectiveTier, hasAtLeastTier, type Tier } from '@/lib/tiers';

export type AgentCategory = 'insight' | 'engagement' | 'plan' | 'reminder' | 'analytics';

export interface AgentTemplate {
  kind: string;
  specialty: string;
  name: string;
  description: string;
  category: AgentCategory;
  isPremium: boolean;
  defaultSchedule: ScheduleConfig;
}

export type ScheduleConfig =
  | { type: 'daily'; time: string; days: number[] }
  | { type: 'weekly'; time: string; days: number[] }
  | { type: 'on_demand' };

export interface DoctorAgentState {
  templateKind: string;
  enabled: boolean;
  lastRunAt: string | null;
  nextRunAt: string | null;
  config: Record<string, unknown>;
}

export interface AgentForDoctor {
  template: AgentTemplate;
  state: DoctorAgentState | null;
  /** True quando doctor pode usar o agente pelo plano atual ou pelo add-on legado. */
  available: boolean;
  /** Plano minimo para liberar este agente. */
  requiredTier: Tier;
  /** Motivo pelo qual esta bloqueado, quando `available=false`. */
  lockedReason?: 'plan_required' | 'premium_required' | 'wrong_specialty';
}

const AGENT_REQUIRED_TIER: Record<string, Tier> = {
  resumo_manha: 'free',
  lembrete_retorno: 'free',
  analise_adesao: 'pro',
  radar_oportunidade: 'pro',
  reengajamento: 'pro',
  cobranca_educada: 'master',
  rascunho_plano: 'master',
  campanhas_inteligentes: 'master',
  copiloto_aprovacoes: 'master',
};

export function getAgentRequiredTier(template: Pick<AgentTemplate, 'kind' | 'isPremium'>): Tier {
  return AGENT_REQUIRED_TIER[template.kind] ?? (template.isPremium ? 'master' : 'free');
}

export function canAccessAgent(
  tier: Tier,
  template: Pick<AgentTemplate, 'kind' | 'isPremium'>,
  hasAssistant = false,
): boolean {
  if (hasAssistant) return true;
  return hasAtLeastTier(tier, getAgentRequiredTier(template));
}

const CROSS_SPECIALTY_KINDS = new Set([
  'resumo_manha',
  'lembrete_retorno',
  'cobranca_educada',
  'reengajamento',
  'analise_adesao',
  'radar_oportunidade',
  'campanhas_inteligentes',
  'copiloto_aprovacoes',
]);

const SPECIALTY_COPY: Record<string, Partial<Record<string, Pick<AgentTemplate, 'name' | 'description'>>>> = {
  medico: {
    resumo_manha: { name: 'Resumo Clínico da Manhã', description: 'Panorama dos pacientes do dia, pendências clínicas, exames recentes e sinais que precisam de revisão.' },
    lembrete_retorno: { name: 'Lembrete de Retorno Médico', description: 'Identifica pacientes com retorno próximo ou vencido para organizar seguimento e continuidade do cuidado.' },
    cobranca_educada: { name: 'Cobrança Educada', description: 'Gera rascunhos respeitosos para pagamentos vencidos. O profissional revisa antes de qualquer envio.' },
    reengajamento: { name: 'Reengajamento Clínico', description: 'Detecta pacientes sem contato recente e prepara mensagem de retomada sem julgamento.' },
    analise_adesao: { name: 'Análise de Seguimento', description: 'Resumo semanal de adesão, check-ins, consultas e pontos que pedem acompanhamento.' },
  },
  personal_trainer: {
    resumo_manha: { name: 'Resumo de Performance', description: 'Panorama dos alunos do dia, treinos previstos, check-ins recentes e queda de consistência.' },
    lembrete_retorno: { name: 'Lembrete de Avaliação', description: 'Avisa quando alunos precisam de reavaliação, ajuste de treino ou retorno de acompanhamento.' },
    cobranca_educada: { name: 'Cobrança Educada', description: 'Gera rascunhos de cobrança em tom profissional para mensalidades vencidas.' },
    reengajamento: { name: 'Reengajamento de Alunos', description: 'Localiza alunos inativos e prepara mensagem curta para trazer a pessoa de volta ao treino.' },
    analise_adesao: { name: 'Análise de Adesão ao Treino', description: 'Relatório semanal de frequência, conclusões de treino e alunos que precisam de ajuste.' },
  },
  fisioterapeuta: {
    resumo_manha: { name: 'Resumo Funcional da Manhã', description: 'Panorama dos atendimentos, evolução funcional recente e pacientes que precisam de atenção.' },
    lembrete_retorno: { name: 'Lembrete de Reavaliação', description: 'Sinaliza pacientes com retorno ou reavaliação funcional próxima.' },
    cobranca_educada: { name: 'Cobrança Educada', description: 'Prepara rascunhos respeitosos para pagamentos vencidos, sempre com aprovação.' },
    reengajamento: { name: 'Reengajamento de Reabilitação', description: 'Detecta pacientes afastados do acompanhamento e sugere mensagem de retomada.' },
    analise_adesao: { name: 'Análise de Adesão Funcional', description: 'Resumo semanal de presença, evolução e riscos de abandono do plano terapêutico.' },
  },
  psicologo: {
    resumo_manha: { name: 'Resumo de Sessões', description: 'Panorama das sessões do dia, retornos próximos e pacientes sem acompanhamento recente.' },
    lembrete_retorno: { name: 'Lembrete de Sessão', description: 'Ajuda a organizar retornos, faltas e próximas sessões.' },
    cobranca_educada: { name: 'Cobrança Educada', description: 'Prepara lembrete financeiro respeitoso e sem pressão moral.' },
    reengajamento: { name: 'Reengajamento Acolhedor', description: 'Identifica pacientes que sumiram e sugere contato cuidadoso de retomada.' },
    analise_adesao: { name: 'Análise de Continuidade', description: 'Resumo semanal de presença, faltas, retornos e continuidade do acompanhamento.' },
  },
};

function adaptTemplateForSpecialty(template: AgentTemplate, specialty: string): AgentTemplate {
  const copy = SPECIALTY_COPY[specialty]?.[template.kind];
  return {
    ...template,
    specialty,
    name: copy?.name ?? template.name,
    description: copy?.description ?? template.description,
  };
}

export async function listTemplatesForSpecialty(
  sb: SupabaseClient<Database>,
  specialty: string,
): Promise<AgentTemplate[]> {
  const { data } = await sb
    .from('agent_templates')
    .select('kind, specialty, name, description, category, is_premium, default_schedule')
    .eq('specialty', specialty)
    .order('is_premium', { ascending: true })
    .order('kind');

  const sourceRows = data && data.length > 0
    ? data
    : ((await sb
        .from('agent_templates')
        .select('kind, specialty, name, description, category, is_premium, default_schedule')
        .eq('specialty', 'nutricionista')
        .order('is_premium', { ascending: true })
        .order('kind')).data ?? []).filter((row) => CROSS_SPECIALTY_KINDS.has(row.kind));

  return sourceRows.map((row) => adaptTemplateForSpecialty({
    kind: row.kind,
    specialty: row.specialty,
    name: row.name,
    description: row.description,
    category: row.category as AgentCategory,
    isPremium: row.is_premium,
    defaultSchedule: row.default_schedule as unknown as ScheduleConfig,
  }, specialty));
}

export async function getDoctorAgentStates(
  sb: SupabaseClient<Database>,
  doctorId: string,
): Promise<Record<string, DoctorAgentState>> {
  const { data } = await sb
    .from('doctor_agents')
    .select('template_kind, enabled, last_run_at, next_run_at, config')
    .eq('doctor_id', doctorId);

  const map: Record<string, DoctorAgentState> = {};
  for (const row of data ?? []) {
    map[row.template_kind] = {
      templateKind: row.template_kind,
      enabled: row.enabled,
      lastRunAt: row.last_run_at,
      nextRunAt: row.next_run_at,
      config: (row.config as Record<string, unknown>) ?? {},
    };
  }
  return map;
}

/**
 * Add-on legado "Apex Assistente". Continua existindo para quem comprou antes,
 * mas a regra principal agora vem de doctors.subscription_tier.
 */
export async function hasAssistantSubscription(
  sb: SupabaseClient<Database>,
  doctorId: string,
): Promise<boolean> {
  const { data } = await sb
    .from('doctor_subscriptions')
    .select('status, current_period_end')
    .eq('doctor_id', doctorId)
    .eq('plan', 'assistente')
    .maybeSingle();
  if (!data) return false;
  if (data.status === 'canceled') return false;
  if (data.current_period_end && new Date(data.current_period_end) < new Date()) {
    return false;
  }
  return data.status === 'active' || data.status === 'trialing' || data.status === 'past_due';
}

export async function getDoctorAgentPlan(
  sb: SupabaseClient<Database>,
  doctorId: string,
): Promise<{ tier: Tier; hasAssistant: boolean }> {
  const [doctorRes, hasAssistant] = await Promise.all([
    sb
      .from('doctors')
      .select('subscription_tier, subscription_expires_at')
      .eq('id', doctorId)
      .maybeSingle(),
    hasAssistantSubscription(sb, doctorId),
  ]);

  return {
    tier: effectiveTier(
      (doctorRes.data?.subscription_tier as Tier | null) ?? null,
      doctorRes.data?.subscription_expires_at ?? null,
    ),
    hasAssistant,
  };
}

export async function canDoctorUseAgent(
  sb: SupabaseClient<Database>,
  doctorId: string,
  template: Pick<AgentTemplate, 'kind' | 'isPremium'>,
): Promise<boolean> {
  const access = await getDoctorAgentPlan(sb, doctorId);
  return canAccessAgent(access.tier, template, access.hasAssistant);
}

export async function getAgentsForDoctor(
  sb: SupabaseClient<Database>,
  doctorId: string,
  specialty: string,
): Promise<AgentForDoctor[]> {
  const [templates, states, access] = await Promise.all([
    listTemplatesForSpecialty(sb, specialty),
    getDoctorAgentStates(sb, doctorId),
    getDoctorAgentPlan(sb, doctorId),
  ]);

  return templates.map((template) => {
    const requiredTier = getAgentRequiredTier(template);
    const available = canAccessAgent(access.tier, template, access.hasAssistant);
    return {
      template,
      state: states[template.kind] ?? null,
      available,
      requiredTier,
      lockedReason: available ? undefined : 'plan_required',
    };
  });
}
