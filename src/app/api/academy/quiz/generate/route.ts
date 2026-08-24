import { NextResponse } from 'next/server';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { generateQuiz } from '@/lib/academy/quiz';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/**
 * POST /api/academy/quiz/generate
 *
 * Body: { tutorialId: string }
 *
 * Gera quiz on-the-fly, persiste em tutorial_quiz_sessions (com correctIndex
 * SOMENTE no servidor), retorna sessionId opaco + perguntas sem respostas.
 * O cliente NUNCA vê correctIndex/rationale antes do /submit.
 */
export async function POST(req: Request): Promise<NextResponse> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { data: profile } = await sb.from('profiles').select('id, role').eq('user_id', user.id).single();
  if (!profile) return NextResponse.json({ error: 'profile not found' }, { status: 404 });
  const profileTyped = profile as { id: string; role: string };

  let body: { tutorialId?: string };
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: 'invalid body' }, { status: 400 }); }
  if (!body.tutorialId) return NextResponse.json({ error: 'tutorialId required' }, { status: 400 });

  const sbAny = untyped(sb);
  const tutRes = await sbAny
    .from('tutorials')
    .select('id, title, transcript_text, audience, published_at, archived_at')
    .eq('id', body.tutorialId)
    .maybeSingle();
  const tutorial = tutRes.data as {
    id: string; title: string;
    transcript_text: string | null;
    audience: string;
    published_at: string | null;
    archived_at: string | null;
  } | null;
  if (!tutorial) return NextResponse.json({ error: 'tutorial not found' }, { status: 404 });
  if (profileTyped.role !== 'admin') {
    if (!tutorial.published_at || tutorial.archived_at) {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    }
    if (tutorial.audience !== 'both' && tutorial.audience !== profileTyped.role) {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    }
  }
  if (!tutorial.transcript_text) {
    return NextResponse.json({ error: 'tutorial has no transcript' }, { status: 400 });
  }

  // Gate: paciente precisa ter completado o tutorial (admin pode preview)
  if (profileTyped.role !== 'admin') {
    const viewRes = await sbAny
      .from('tutorial_views')
      .select('completed_at')
      .eq('user_profile_id', profileTyped.id)
      .eq('tutorial_id', tutorial.id)
      .maybeSingle();
    const view = viewRes.data as { completed_at: string | null } | null;
    if (!view?.completed_at) {
      return NextResponse.json({ error: 'tutorial not completed yet' }, { status: 403 });
    }
  }

  const result = await generateQuiz(tutorial.transcript_text, tutorial.title);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 502 });
  }

  // Persiste session no DB com correctIndex/rationale (server-side only).
  // RLS bloqueia client SELECT — só service_role consegue ler.
  const sbAdmin = createAdminClient();
  const adminAny = sbAdmin as unknown as {
    from: (t: string) => {
      insert: (d: Record<string, unknown>) => {
        select: (c: string) => {
          single: () => Promise<{ data: { id: string } | null; error: { message: string } | null }>;
        };
      };
    };
  };
  const insertRes = await adminAny.from('tutorial_quiz_sessions').insert({
    tutorial_id: tutorial.id,
    user_profile_id: profileTyped.id,
    questions_json: result.quiz.questions,
    model_used: result.quiz.modelUsed,
  }).select('id').single();
  if (insertRes.error || !insertRes.data) {
    return NextResponse.json(
      { error: 'session_persist_failed', detail: insertRes.error?.message },
      { status: 500 }
    );
  }
  const sessionId = insertRes.data.id;

  // Cliente só recebe sessionId + safeQuestions (sem correctIndex/rationale)
  const safeQuestions = result.quiz.questions.map((q) => ({
    question: q.question,
    options: q.options,
  }));

  return NextResponse.json({
    ok: true,
    tutorialId: tutorial.id,
    sessionId,
    questions: safeQuestions,
  });
}
