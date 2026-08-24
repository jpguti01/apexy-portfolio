import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { createApproval } from '../approvals';

type PendingLookupClient = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (column: string, value: unknown) => {
        eq: (column: string, value: unknown) => {
          eq: (column: string, value: unknown) => {
            limit: (count: number) => Promise<{ data: Array<{ id: string }> | null }>;
          };
        };
      };
    };
  };
};

export async function hasPendingTemplateApproval(
  sb: SupabaseClient<Database>,
  args: { doctorId: string; templateKind: string },
): Promise<boolean> {
  const { data } = await (sb as unknown as PendingLookupClient)
    .from('agent_approvals')
    .select('id')
    .eq('doctor_id', args.doctorId)
    .eq('template_kind', args.templateKind)
    .eq('status', 'pending')
    .limit(1);

  return (data?.length ?? 0) > 0;
}

export async function createAgentReportApproval(
  sb: SupabaseClient<Database>,
  args: {
    agentRunId: string;
    doctorId: string;
    templateKind: string;
    markdown: string;
    contextSummary: string;
    payload: Record<string, unknown>;
  },
): Promise<'created' | 'duplicate' | { error: string }> {
  const alreadyPending = await hasPendingTemplateApproval(sb, {
    doctorId: args.doctorId,
    templateKind: args.templateKind,
  });
  if (alreadyPending) return 'duplicate';

  const result = await createApproval(sb, {
    agent_run_id: args.agentRunId,
    doctor_id: args.doctorId,
    patient_id: null,
    template_kind: args.templateKind,
    kind: 'report',
    draft_text: args.markdown,
    draft_json: args.payload,
    context_summary: args.contextSummary,
  });

  return 'error' in result ? { error: result.error } : 'created';
}
