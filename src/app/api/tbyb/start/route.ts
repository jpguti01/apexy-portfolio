import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { createSession, appendMessage } from '@/lib/marketplace/tbyb';

const Body = z.object({
  doctor_id: z.string().uuid(),
  brief_id: z.string().uuid().optional(),
  anon_session_id: z.string().min(8).max(128).optional(),
});

const INITIAL_APEX_MESSAGE = `Olá! Sou o Apex, e tô aqui pra ajudar você a conhecer melhor este profissional antes de decidir agendar uma consulta paga.

Conta um pouco — qual seu objetivo principal e o que você gostaria de saber sobre a abordagem dele(a)?`;

export async function POST(req: Request) {
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch (e) {
    return NextResponse.json({ error: 'invalid_body', details: String(e) }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  let patientProfileId: string | null = null;
  if (auth.user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', auth.user.id)
      .maybeSingle();
    patientProfileId = profile?.id ?? null;
  }

  const admin = createAdminClient();

  // Reusa session existente se já tem ativa pro mesmo doctor + brief
  if (patientProfileId) {
    const { data: existing } = await admin
      .from('tbyb_sessions')
      .select('id')
      .eq('doctor_id', body.doctor_id)
      .eq('patient_id', patientProfileId)
      .in('status', ['active', 'review'])
      .order('started_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (existing) {
      return NextResponse.json({ session_id: existing.id, reused: true });
    }
  }

  const session = await createSession(admin, {
    doctor_id: body.doctor_id,
    brief_id: body.brief_id ?? null,
    patient_id: patientProfileId,
    anon_session_id: patientProfileId ? null : body.anon_session_id ?? null,
  });

  await appendMessage(admin, session.id, 'apex', INITIAL_APEX_MESSAGE);

  return NextResponse.json({ session_id: session.id, reused: false });
}
