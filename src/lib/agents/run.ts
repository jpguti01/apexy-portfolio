import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { resumoManhaRunner } from './runners/resumo-manha';
import { lembreteRetornoRunner } from './runners/lembrete-retorno';
import { cobrancaEducadaRunner } from './runners/cobranca-educada';
import { reengajamentoRunner } from './runners/reengajamento';
import { rascunhoPlanoRunner } from './runners/rascunho-plano';
import { analiseAdesaoRunner } from './runners/analise-adesao';
import { radarOportunidadeRunner } from './runners/radar-oportunidade';
import { campanhasInteligentesRunner } from './runners/campanhas-inteligentes';
import { copilotoAprovacoesRunner } from './runners/copiloto-aprovacoes';
import { canDoctorUseAgent, getAgentRequiredTier } from './registry';
import { computeNextRunAt } from './scheduler';
import type { ScheduleConfig } from './registry';
import type { AgentRunner, AgentRunOutput } from './runners/types';

export const RUNNERS: Record<string, AgentRunner> = {
  resumo_manha: resumoManhaRunner,
  lembrete_retorno: lembreteRetornoRunner,
  cobranca_educada: cobrancaEducadaRunner,
  reengajamento: reengajamentoRunner,
  rascunho_plano: rascunhoPlanoRunner,
  analise_adesao: analiseAdesaoRunner,
  radar_oportunidade: radarOportunidadeRunner,
  campanhas_inteligentes: campanhasInteligentesRunner,
  copiloto_aprovacoes: copilotoAprovacoesRunner,
};

const PLAN_GATED_KINDS = new Set([
  'cobranca_educada',
  'reengajamento',
  'rascunho_plano',
  'analise_adesao',
  'radar_oportunidade',
  'campanhas_inteligentes',
  'copiloto_aprovacoes',
]);

export interface AgentRunRecord {
  doctorAgentId: string;
  doctorId: string;
  templateKind: string;
}

export interface RunResult {
  agentId: string;
  templateKind: string;
  status: 'success' | 'failed' | 'skipped';
  output?: AgentRunOutput;
  error?: string;
  durationMs: number;
}

export async function runAgent(
  sb: SupabaseClient<Database>,
  record: AgentRunRecord,
): Promise<RunResult> {
  const started = Date.now();
  const runner = RUNNERS[record.templateKind];

  if (!runner) {
    await sb.from('agent_runs').insert({
      doctor_agent_id: record.doctorAgentId,
      status: 'skipped',
      started_at: new Date(started).toISOString(),
      finished_at: new Date().toISOString(),
      error_message: `no_runner_for_kind:${record.templateKind}`,
    });
    return {
      agentId: record.doctorAgentId,
      templateKind: record.templateKind,
      status: 'skipped',
      error: 'no_runner',
      durationMs: 0,
    };
  }

  if (PLAN_GATED_KINDS.has(record.templateKind)) {
    const canUse = await canDoctorUseAgent(sb, record.doctorId, {
      kind: record.templateKind,
      isPremium: true,
    });
    if (!canUse) {
      const requiredTier = getAgentRequiredTier({ kind: record.templateKind, isPremium: true });
      await sb.from('agent_runs').insert({
        doctor_agent_id: record.doctorAgentId,
        status: 'skipped',
        started_at: new Date(started).toISOString(),
        finished_at: new Date().toISOString(),
        error_message: `plan_required:${requiredTier}`,
      });
      return {
        agentId: record.doctorAgentId,
        templateKind: record.templateKind,
        status: 'skipped',
        error: `plan_required:${requiredTier}`,
        durationMs: 0,
      };
    }
  }

  const sbRun = sb as unknown as {
    from: (t: string) => {
      insert: (d: Record<string, unknown>) => {
        select: (c: string) => {
          single: () => Promise<{ data: { id: string } | null; error?: { message: string } | null }>;
        };
      };
      update: (d: Record<string, unknown>) => {
        eq: (col: string, val: unknown) => Promise<{ error?: { message: string } | null }>;
      };
    };
  };

  const { data: runRow, error: runInsertError } = await sbRun
    .from('agent_runs')
    .insert({
      doctor_agent_id: record.doctorAgentId,
      status: 'running',
      started_at: new Date(started).toISOString(),
    })
    .select('id')
    .single();

  if (runInsertError || !runRow) {
    const message = runInsertError?.message ?? 'agent_run_insert_failed';
    return {
      agentId: record.doctorAgentId,
      templateKind: record.templateKind,
      status: 'failed',
      error: message,
      durationMs: Date.now() - started,
    };
  }

  try {
    const output = await runner(sb, record.doctorId, {
      agentRunId: runRow.id,
      doctorAgentId: record.doctorAgentId,
      templateKind: record.templateKind,
    });
    const finished = new Date();
    await sbRun.from('agent_runs').update({
      status: 'success',
      finished_at: finished.toISOString(),
      output_json: output as never,
      approvals_created: (output.stats?.draftsCreated as number) ?? 0,
    }).eq('id', runRow.id);

    const { data: tplRow } = await (sb as unknown as {
      from: (t: string) => {
        select: (c: string) => {
          eq: (col: string, val: unknown) => {
            maybeSingle: () => Promise<{ data: { default_schedule: ScheduleConfig } | null }>;
          };
        };
      };
    })
      .from('agent_templates')
      .select('default_schedule')
      .eq('kind', record.templateKind)
      .maybeSingle();

    const schedule = tplRow?.default_schedule;
    const nextRunDate = schedule ? computeNextRunAt(schedule, finished) : null;
    const nextRun = nextRunDate ? nextRunDate.toISOString() : null;

    await sb
      .from('doctor_agents')
      .update({
        last_run_at: finished.toISOString(),
        next_run_at: nextRun,
      })
      .eq('id', record.doctorAgentId);

    return {
      agentId: record.doctorAgentId,
      templateKind: record.templateKind,
      status: 'success',
      output,
      durationMs: finished.getTime() - started,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await sbRun.from('agent_runs').update({
      status: 'failed',
      finished_at: new Date().toISOString(),
      error_message: message.slice(0, 500),
    }).eq('id', runRow.id);
    return {
      agentId: record.doctorAgentId,
      templateKind: record.templateKind,
      status: 'failed',
      error: message,
      durationMs: Date.now() - started,
    };
  }
}

export async function listAgentsDue(
  sb: SupabaseClient<Database>,
  now: Date = new Date(),
): Promise<AgentRunRecord[]> {
  const kinds = Object.keys(RUNNERS);
  const { data } = await (sb as unknown as DueAgentsClient)
    .from('doctor_agents')
    .select('id, doctor_id, template_kind, next_run_at, agent_templates!inner(default_schedule)')
    .eq('enabled', true)
    .in('template_kind', kinds);

  const eligible = (data ?? []).filter((row) => {
    const template = Array.isArray(row.agent_templates) ? row.agent_templates[0] : row.agent_templates;
    const schedule = template?.default_schedule as ScheduleConfig | null | undefined;
    if (schedule?.type === 'on_demand') return false;
    if (!row.next_run_at) return true;
    return new Date(row.next_run_at) <= now;
  });

  return eligible.map((row) => ({
    doctorAgentId: row.id,
    doctorId: row.doctor_id,
    templateKind: row.template_kind,
  }));
}

type DueAgentRow = {
  id: string;
  doctor_id: string;
  template_kind: string;
  next_run_at: string | null;
  agent_templates?: { default_schedule: ScheduleConfig | null } | Array<{ default_schedule: ScheduleConfig | null }> | null;
};

type DueAgentsClient = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (column: string, value: unknown) => {
        in: (column: string, values: unknown[]) => Promise<{ data: DueAgentRow[] | null }>;
      };
    };
  };
};
