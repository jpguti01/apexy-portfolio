// Cron de execução dos agentes Free da Loja de Agentes.
// Roda 1× ao dia (vercel.json) e processa doctor_agents com next_run_at vencido.
//
// Auth: header `Authorization: Bearer <CRON_SECRET>` — Vercel Cron envia
// automaticamente quando CRON_SECRET está nas env vars.
//
// MVP Sprint 3: executa só os 2 agentes free (resumo_manha + lembrete_retorno)
// sem chamadas LLM. Agentes premium + ações com aprovação humana entram no Sprint 5.
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { listAgentsDue, runAgent } from '@/lib/agents/run';

function isCronRequest(req: Request): boolean {
  const secret = req.headers.get('authorization')?.replace('Bearer ', '');
  return !!process.env.CRON_SECRET && secret === process.env.CRON_SECRET;
}

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: Request) {
  if (!isCronRequest(req)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  const due = await listAgentsDue(supabase);
  if (due.length === 0) {
    return NextResponse.json({ ok: true, processed: 0 });
  }

  // Roda sequencial pra evitar burst de queries no DB. Volume MVP < 50 agentes.
  const results = [];
  for (const record of due) {
    const result = await runAgent(supabase, record);
    results.push({
      agent_id: result.agentId,
      kind: result.templateKind,
      status: result.status,
      duration_ms: result.durationMs,
    });
  }

  const successCount = results.filter((r) => r.status === 'success').length;
  const failedCount = results.filter((r) => r.status === 'failed').length;

  return NextResponse.json({
    ok: true,
    processed: results.length,
    success: successCount,
    failed: failedCount,
    results,
  });
}
