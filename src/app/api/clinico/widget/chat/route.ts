import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { createAdminClient } from '@/lib/supabase/server';
import { validateBearer, resolveAgent } from '@/lib/clinico-widget/auth';
import { runAgent } from '@/lib/clinico-widget/agent';
import { dispatchTool } from '@/lib/clinico-widget/tools';
import { buildSystemPrompt } from '@/lib/clinico-widget/system-prompt';
import { getPatientSummary } from '@/lib/clinico-widget/tools/get-patient-summary';
import type { ToolContext } from '@/lib/clinico-widget/tools/types';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

type DbMessageRow = {
  role: 'user' | 'assistant' | 'tool_use' | 'tool_result';
  content: unknown;
};

export async function POST(req: NextRequest) {
  try {
    const secret = process.env.CHATWOOT_DASHBOARD_SECRET;
    if (!secret) {
      return NextResponse.json({ error: 'server_misconfigured' }, { status: 500 });
    }
    if (!validateBearer(req.headers.get('authorization'), secret)) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    }

    let body: { session_id?: string; user_message?: string };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
    }
    const { session_id, user_message } = body;
    if (!session_id || !user_message) {
      return NextResponse.json({ error: 'missing_fields' }, { status: 400 });
    }

    const supabase = createAdminClient();

    // Carrega session
    const { data: session } = await supabase
      .from('clinico_widget_sessions')
      .select('id, patient_id, agent_email, agent_role')
      .eq('id', session_id)
      .maybeSingle();

    const sess = session as
      | { id: string; patient_id: string | null; agent_email: string; agent_role: 'doctor' | 'admin' }
      | null;

    if (!sess || !sess.patient_id) {
      return NextResponse.json({ error: 'session_not_found_or_no_patient' }, { status: 404 });
    }

    // Resolve doctorId pra contexto
    const agent = await resolveAgent(sess.agent_email, supabase);
    const doctorId = agent.ok ? agent.doctorId : null;

    const ctx: ToolContext = {
      role: sess.agent_role,
      doctorId,
      sessionPatientId: sess.patient_id,
      supabase,
    };

    // Dados pra system prompt
    const summaryRes = await getPatientSummary({ patient_id: sess.patient_id }, ctx);
    const summary = summaryRes.ok ? summaryRes.data : null;
    const systemPrompt = buildSystemPrompt({
      patientName: summary?.name ?? 'Paciente',
      patientId: sess.patient_id,
      ageYears: summary?.ageYears ?? null,
      goal: summary?.goal ?? null,
      summaryText: summary
        ? `Plano vigente: ${summary.activePlanTitle ?? 'nenhum'}; Próxima consulta: ${
            summary.nextAppointmentDate ?? 'nenhuma'
          }; Financeiro: ${summary.financialStatus}.`
        : '',
    });

    // Carrega histórico do banco e converte pra formato Anthropic
    const { data: history } = await supabase
      .from('clinico_widget_messages')
      .select('role, content')
      .eq('session_id', sess.id)
      .order('created_at', { ascending: true });

    const dbHistory = (history ?? []) as DbMessageRow[];
    const messages: Anthropic.MessageParam[] = [];
    for (const row of dbHistory) {
      // Apenas role 'user' e 'assistant' são mensagens completas; tool_use/tool_result já estão no content correspondente
      if (row.role === 'user' || row.role === 'assistant') {
        messages.push({ role: row.role, content: row.content as Anthropic.MessageParam['content'] });
      }
    }
    messages.push({ role: 'user', content: user_message });

    // Persiste user message
    await supabase.from('clinico_widget_messages').insert({
      session_id: sess.id,
      role: 'user',
      content: user_message,
    });

    // Roda agent
    const result = await runAgent({
      anthropic,
      systemPrompt,
      messages,
      ctx,
      dispatch: dispatchTool,
    });

    if (!result.ok) {
      console.error(
        JSON.stringify({ evt: 'clinico_widget_chat_agent_failed', detail: result.error }),
      );
      return NextResponse.json({ error: 'agent_failed' }, { status: 500 });
    }

    // Persiste assistant message
    await supabase.from('clinico_widget_messages').insert({
      session_id: sess.id,
      role: 'assistant',
      content: result.text,
    });

    // Update last_active_at
    await supabase
      .from('clinico_widget_sessions')
      .update({ last_active_at: new Date().toISOString() })
      .eq('id', sess.id);

    return NextResponse.json({ text: result.text });
  } catch (err) {
    console.error(
      JSON.stringify({ evt: 'clinico_widget_chat_failed', error: String(err) }),
    );
    return NextResponse.json({ error: 'internal_error' }, { status: 500 });
  }
}
