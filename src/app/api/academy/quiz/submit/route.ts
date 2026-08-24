import { NextResponse } from 'next/server';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { scoreQuiz, type QuizQuestion } from '@/lib/academy/quiz';

export const dynamic = 'force-dynamic';

/**
 * POST /api/academy/quiz/submit
 *
 * Body: { sessionId: string, answers: number[] }
 *
 * Lookup session no DB (server-side authoritative), scoreia com correctIndex
 * que veio do Claude (não do client), audita + concede token se passou.
 * Defesas: TTL 15min, single-submit, user/tutorial ownership.
 */
export async function POST(req: Request): Promise<NextResponse> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { data: profile } = await sb.from('profiles').select('id, role').eq('user_id', user.id).single();
  if (!profile) return NextResponse.json({ error: 'profile not found' }, { status: 404 });
  const profileTyped = profile as { id: string; role: string };

  let body: { sessionId?: string; answers?: number[] };
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: 'invalid body' }, { status: 400 }); }

  if (!body.sessionId || !Array.isArray(body.answers)) {
    return NextResponse.json({ error: 'sessionId and answers required' }, { status: 400 });
  }

  // Lookup session via admin client (RLS bloqueia client SELECT)
  const sbAdmin = createAdminClient();
  type SessionRow = {
    id: string;
    tutorial_id: string;
    user_profile_id: string;
    questions_json: QuizQuestion[];
    model_used: string | null;
    expires_at: string;
    submitted_at: string | null;
  };
  const adminAny = sbAdmin as unknown as {
    from: (t: string) => {
      select: (c: string) => {
        eq: (col: string, val: unknown) => {
          maybeSingle: () => Promise<{ data: SessionRow | null }>;
        };
      };
      update: (d: Record<string, unknown>) => {
        eq: (col: string, val: unknown) => Promise<{ error: { message: string } | null }>;
      };
      insert: (d: Record<string, unknown>) => Promise<{ error: { message: string } | null }>;
    };
  };
  const sessRes = await adminAny.from('tutorial_quiz_sessions')
    .select('id, tutorial_id, user_profile_id, questions_json, model_used, expires_at, submitted_at')
    .eq('id', body.sessionId)
    .maybeSingle();
  const session = sessRes.data;
  if (!session) {
    return NextResponse.json({ error: 'session not found' }, { status: 404 });
  }
  if (session.user_profile_id !== profileTyped.id) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }
  if (session.submitted_at) {
    return NextResponse.json({ error: 'session already submitted' }, { status: 409 });
  }
  if (new Date(session.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ error: 'session expired' }, { status: 410 });
  }

  // Re-check tutorial access (caso role tenha mudado entre /generate e /submit)
  const sbAny = untyped(sb);
  const tutRes = await sbAny
    .from('tutorials')
    .select('id, audience, published_at, archived_at')
    .eq('id', session.tutorial_id)
    .maybeSingle();
  const tutorial = tutRes.data as {
    id: string; audience: string;
    published_at: string | null; archived_at: string | null;
  } | null;
  if (!tutorial) return NextResponse.json({ error: 'tutorial not found' }, { status: 404 });
  if (profileTyped.role !== 'admin') {
    if (!tutorial.published_at || tutorial.archived_at) {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    }
    if (tutorial.audience !== 'both' && tutorial.audience !== profileTyped.role) {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    }
    // Re-check completion gate (não estava em /submit antes — agora sim)
    const viewRes = await sbAny
      .from('tutorial_views')
      .select('completed_at')
      .eq('user_profile_id', profileTyped.id)
      .eq('tutorial_id', tutorial.id)
      .maybeSingle();
    const view = viewRes.data as { completed_at: string | null } | null;
    if (!view?.completed_at) {
      return NextResponse.json({ error: 'tutorial not completed' }, { status: 403 });
    }
  }

  const questions = session.questions_json;
  if (!Array.isArray(questions) || questions.length === 0) {
    return NextResponse.json({ error: 'session corrupted' }, { status: 500 });
  }

  let scoreResult;
  try {
    scoreResult = scoreQuiz(questions, body.answers);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'score_failed' }, { status: 400 });
  }

  // Marca session submitted IMEDIATAMENTE (single-use) — antes do token award
  // pra evitar race condition de double-submit.
  const updRes = await adminAny.from('tutorial_quiz_sessions')
    .update({ submitted_at: new Date().toISOString() })
    .eq('id', session.id);
  if (updRes.error) {
    return NextResponse.json({ error: 'session lock failed', detail: updRes.error.message }, { status: 500 });
  }

  // Token award se passou — só na primeira passada por tutorial
  let tokenAwarded = 0;
  if (scoreResult.passed) {
    const existingRes = await adminAny.from('tutorial_quiz_attempts')
      .select('id')
      .eq('user_profile_id', profileTyped.id);
    // NB: usei admin pra contar attempts passados; reusa pattern existing
    type AttemptRow = { id: string; passed?: boolean; tutorial_id?: string };
    void (existingRes as unknown as { data: AttemptRow[] | null });

    // Mais robusto: count específico via select head
    const countRes = await sbAny.from('tutorial_quiz_attempts')
      .select('id', { count: 'exact', head: true })
      .eq('user_profile_id', profileTyped.id)
      .eq('tutorial_id', session.tutorial_id)
      .eq('passed', true);
    const existingPassed = (countRes as { count?: number | null }).count ?? 0;

    if (existingPassed === 0) {
      try {
        const { data: patientRow } = await sbAny
          .from('patients').select('id').eq('profile_id', profileTyped.id).maybeSingle();
        const patientId = (patientRow as { id?: string } | null)?.id;
        if (patientId) {
          const { earnTokens } = await import('@/lib/tokens/earn');
          const earnRes = await earnTokens(patientId, 'tutorial_quiz_passed', {
            sourceKind: 'tutorial',
            sourceId: session.tutorial_id,
          });
          if (earnRes.ok) tokenAwarded = earnRes.delta;
        }
      } catch (err) {
        console.warn('[quiz/submit] token award failed', err);
      }
    }
  }

  // Audit em tutorial_quiz_attempts
  await adminAny.from('tutorial_quiz_attempts').insert({
    tutorial_id: session.tutorial_id,
    user_profile_id: profileTyped.id,
    questions_json: questions,
    answers_json: body.answers,
    score: scoreResult.score,
    total: scoreResult.total,
    passed: scoreResult.passed,
    token_awarded: tokenAwarded || null,
    model_used: session.model_used ?? 'claude-sonnet-4-6',
  });

  return NextResponse.json({
    ok: true,
    score: scoreResult.score,
    total: scoreResult.total,
    passed: scoreResult.passed,
    passThreshold: scoreResult.passThreshold,
    correctIndices: scoreResult.correctIndices,
    rationales: questions.map((q) => q.rationale),
    tokenAwarded,
  });
}
