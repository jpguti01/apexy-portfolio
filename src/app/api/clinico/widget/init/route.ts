import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { validateBearer, resolveAgent } from '@/lib/clinico-widget/auth';
import { getPatientByPhone } from '@/lib/clinico-widget/tools/get-patient-by-phone';
import { getPatientSummary } from '@/lib/clinico-widget/tools/get-patient-summary';
import type { ToolContext } from '@/lib/clinico-widget/tools/types';

export async function POST(req: NextRequest) {
  try {
    const secret = process.env.CHATWOOT_DASHBOARD_SECRET;
    if (!secret) {
      return NextResponse.json({ error: 'server_misconfigured' }, { status: 500 });
    }

    const authHeader = req.headers.get('authorization');
    if (!validateBearer(authHeader, secret)) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    }

    let body: { agent_email?: string; contact_phone?: string; conversation_id?: number };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
    }

    const { agent_email, contact_phone, conversation_id } = body;
    if (!agent_email || !contact_phone || typeof conversation_id !== 'number') {
      return NextResponse.json({ error: 'missing_fields' }, { status: 400 });
    }

    const supabase = createAdminClient();

    const agent = await resolveAgent(agent_email, supabase);
    if (!agent.ok) {
      return NextResponse.json({ error: agent.reason }, { status: 403 });
    }

    // Lookup paciente — usa role-aware filter via ToolContext temporário (sem patient ainda)
    const lookupCtx: ToolContext = {
      role: agent.role,
      doctorId: agent.doctorId,
      sessionPatientId: '',
      supabase,
    };
    const lookup = await getPatientByPhone({ phone: contact_phone }, lookupCtx);

    if (!lookup.ok) {
      console.error(
        JSON.stringify({ evt: 'clinico_widget_init_lookup_failed', detail: lookup.error }),
      );
      return NextResponse.json({ error: 'lookup_failed' }, { status: 500 });
    }

    console.log(
      JSON.stringify({
        evt: 'clinico_widget_init',
        agent_email,
        conversation_id,
        patient_found: !!lookup.data,
      }),
    );

    if (!lookup.data) {
      return NextResponse.json({
        session_id: null,
        patient: null,
        summary: null,
      });
    }

    const patient = lookup.data;

    // Upsert session
    const { data: sessionRow, error: sErr } = await supabase
      .from('clinico_widget_sessions')
      .upsert(
        {
          chatwoot_conversation_id: conversation_id,
          patient_id: patient.patientId,
          agent_email,
          agent_role: agent.role,
          last_active_at: new Date().toISOString(),
        },
        { onConflict: 'chatwoot_conversation_id' },
      )
      .select('id')
      .single();

    if (sErr || !sessionRow) {
      return NextResponse.json({ error: 'session_upsert_failed' }, { status: 500 });
    }

    // Carrega summary
    const summaryCtx: ToolContext = {
      role: agent.role,
      doctorId: agent.doctorId,
      sessionPatientId: patient.patientId,
      supabase,
    };
    const summary = await getPatientSummary({ patient_id: patient.patientId }, summaryCtx);

    return NextResponse.json({
      session_id: (sessionRow as { id: string }).id,
      patient: {
        patient_id: patient.patientId,
        name: patient.name,
        phone: patient.phone,
      },
      summary: summary.ok ? summary.data : null,
    });
  } catch (err) {
    console.error(
      JSON.stringify({ evt: 'clinico_widget_init_failed', error: String(err) }),
    );
    return NextResponse.json({ error: 'internal_error' }, { status: 500 });
  }
}
