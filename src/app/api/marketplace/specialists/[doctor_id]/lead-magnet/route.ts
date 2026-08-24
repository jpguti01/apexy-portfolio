import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { createBrief, persistMatches } from '@/lib/marketplace/matchmaking';
import { appendMessage, createSession, transitionToReview } from '@/lib/marketplace/tbyb';
import { consumeApiRateLimit, rateLimitResponse } from '@/lib/security/rate-limit';
import {
  estimateMacroLead,
  goalLabel,
  macroLeadSummary,
  type MacroLeadInput,
} from '@/lib/marketplace/presence-engine';

export const dynamic = 'force-dynamic';

const Specialty = z.enum(['nutricionista', 'personal_trainer', 'medico', 'psicologo', 'fisioterapeuta']);

const MacroInput = z.object({
  sex: z.enum(['female', 'male']),
  age: z.number().int().min(13).max(90),
  weightKg: z.number().min(35).max(250),
  heightCm: z.number().min(120).max(230),
  activity: z.enum(['sedentary', 'light', 'moderate', 'high']),
  goal: z.enum(['fat_loss', 'hypertrophy', 'performance', 'health']),
});

const Body = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().max(160).optional(),
  whatsapp: z.string().trim().max(40).optional(),
  city: z.string().trim().max(120).optional(),
  anon_session_id: z.string().trim().min(8).max(128).optional(),
  macro_input: MacroInput,
});

type Params = {
  params: Promise<{ doctor_id: string }>;
};

export async function POST(request: Request, { params }: Params) {
  const rateLimit = await consumeApiRateLimit(request, {
    scope: 'public-macro-lead',
    limit: 8,
    windowSeconds: 60 * 60,
    failClosed: true,
  });
  if (!rateLimit.allowed) return rateLimitResponse(rateLimit);

  const { doctor_id } = await params;
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await request.json());
  } catch (error) {
    return NextResponse.json({ error: 'invalid_body', details: String(error) }, { status: 400 });
  }

  const email = body.email?.trim() ?? '';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'email_invalido' }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: doctor, error: doctorError } = await admin
    .from('doctors')
    .select('id, specialty, public_slug, is_listed_in_marketplace')
    .eq('id', doctor_id)
    .maybeSingle();

  if (doctorError || !doctor || !doctor.public_slug || !doctor.is_listed_in_marketplace) {
    return NextResponse.json({ error: 'specialist_not_found' }, { status: 404 });
  }

  const specialty = Specialty.safeParse(doctor.specialty);
  if (!specialty.success) {
    return NextResponse.json({ error: 'unsupported_specialty' }, { status: 400 });
  }

  const userClient = await createClient();
  const { data: auth } = await userClient.auth.getUser();
  let patientProfileId: string | null = null;
  if (auth.user) {
    const { data: profile } = await admin
      .from('profiles')
      .select('id')
      .eq('user_id', auth.user.id)
      .maybeSingle();
    patientProfileId = profile?.id ?? null;
  }

  const anonSessionId = patientProfileId ? null : body.anon_session_id ?? randomUUID();
  const estimate = estimateMacroLead(body.macro_input as MacroLeadInput);
  const contact = [
    body.name ? `Nome: ${body.name}` : null,
    email ? `Email: ${email}` : null,
    body.whatsapp ? `WhatsApp: ${body.whatsapp}` : null,
  ].filter(Boolean).join(' | ');
  const summary = [
    'Lead capturado pelo widget publico de macros.',
    contact || 'Contato anonimo: continuar pelo fluxo Try-before-you-buy.',
    macroLeadSummary(body.macro_input as MacroLeadInput, estimate),
    'Proxima acao sugerida: responder com uma avaliacao inicial e convite para consulta.',
  ].join('\n');

  try {
    const brief = await createBrief(admin, {
      specialty: specialty.data,
      goal: `Calcular macros para ${goalLabel(body.macro_input.goal)}`,
      preferences: [
        'Origem: widget publico de macros',
        contact,
        `Resumo: ${estimate.calories} kcal, P${estimate.proteinG} C${estimate.carbsG} G${estimate.fatG}`,
      ].filter(Boolean).join(' | ').slice(0, 500),
      restrictions: summary.slice(0, 1000),
      city: body.city || null,
      consultation_mode: 'any',
      patient_id: patientProfileId,
      anon_session_id: anonSessionId,
    });

    await persistMatches(admin, brief.id, [{
      doctor_id,
      rank: 1,
      score: 94,
      reason: `Lead veio do calculador de macros: ${goalLabel(body.macro_input.goal)} com estimativa ${estimate.calories} kcal.`.slice(0, 500),
    }]);

    const session = await createSession(admin, {
      brief_id: brief.id,
      doctor_id,
      patient_id: patientProfileId,
      anon_session_id: anonSessionId,
    });
    await appendMessage(admin, session.id, 'patient', summary);
    await appendMessage(
      admin,
      session.id,
      'apex',
      'Preparei este lead para revisao do especialista com estimativa inicial, origem e proximo passo recomendado.',
    );
    await transitionToReview(admin, session.id, summary);

    return NextResponse.json({
      ok: true,
      brief_id: brief.id,
      session_id: session.id,
      estimate,
    });
  } catch (error) {
    console.error('[lead-magnet] capture failed', error);
    return NextResponse.json({ error: 'capture_failed' }, { status: 500 });
  }
}
