import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

/** Saída padronizada de qualquer runner de agente. */
export interface AgentRunOutput {
  /** Markdown human-readable pra exibir no /doctor/loja-agentes e no cockpit. */
  markdown: string;
  /** Métricas auxiliares pra UI mostrar (ex: número de pacientes afetados). */
  stats?: Record<string, number | undefined>;
  /** Listagem estruturada quando aplicável (pra ações de follow-up). */
  items?: Array<Record<string, unknown>>;
}

export interface AgentRunContext {
  agentRunId?: string;
  doctorAgentId?: string;
  templateKind?: string;
}

export type AgentRunner = (
  sb: SupabaseClient<Database>,
  doctorId: string,
  context?: AgentRunContext,
) => Promise<AgentRunOutput>;
