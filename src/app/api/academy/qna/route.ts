import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { answerInlineQuestion } from '@/lib/academy/qna';
import { chunkPlainTranscriptByProportion } from '@/lib/academy/transcribe';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/**
 * POST /api/academy/qna
 *
 * Body: { tutorialId: string, question: string, timestampSec: number }
 *
 * Pega chunk do transcript ao redor de timestampSec, manda pro Claude com
 * persona Apex e retorna resposta curta. Audita em tutorial_qna_logs.
 */
export async function POST(req: Request): Promise<NextResponse> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { data: profile } = await sb
    .from('profiles')
    .select('id, role')
    .eq('user_id', user.id)
    .single();
  if (!profile) return NextResponse.json({ error: 'profile not found' }, { status: 404 });
  const profileTyped = profile as { id: string; role: string };

  let body: { tutorialId?: string; question?: string; timestampSec?: number };
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: 'invalid body' }, { status: 400 }); }

  if (!body.tutorialId || !body.question || typeof body.timestampSec !== 'number') {
    return NextResponse.json({ error: 'tutorialId, question, timestampSec required' }, { status: 400 });
  }

  const sbAny = untyped(sb);
  const tutRes = await sbAny
    .from('tutorials')
    .select('id, title, description, duration_sec, transcript_text, qna_enabled, audience, published_at, archived_at')
    .eq('id', body.tutorialId)
    .maybeSingle();
  const tutorial = tutRes.data as {
    id: string;
    title: string;
    description: string | null;
    duration_sec: number;
    transcript_text: string | null;
    qna_enabled: boolean;
    audience: string;
    published_at: string | null;
    archived_at: string | null;
  } | null;
  if (!tutorial) return NextResponse.json({ error: 'tutorial not found' }, { status: 404 });
  if (!tutorial.qna_enabled) {
    return NextResponse.json({ error: 'qna disabled for this tutorial' }, { status: 403 });
  }
  if (profileTyped.role !== 'admin') {
    if (!tutorial.published_at || tutorial.archived_at) {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    }
    if (tutorial.audience !== 'both' && tutorial.audience !== profileTyped.role) {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    }
  }

  const chunk = tutorial.transcript_text
    ? chunkPlainTranscriptByProportion(
        tutorial.transcript_text,
        body.timestampSec,
        tutorial.duration_sec || 1
      )
    : '';

  const result = await answerInlineQuestion({
    question: body.question,
    tutorialTitle: tutorial.title,
    tutorialDescription: tutorial.description,
    timestampSec: body.timestampSec,
    contextChunk: chunk,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 502 });
  }

  // Audit log (fire-and-forget)
  sbAny.from('tutorial_qna_logs').insert({
    tutorial_id: tutorial.id,
    user_profile_id: profileTyped.id,
    timestamp_sec: body.timestampSec,
    question: body.question.slice(0, 500),
    answer: result.answer.slice(0, 3000),
    context_chunk: chunk.slice(0, 4000),
    model_used: result.modelUsed,
    tokens_in: result.tokensIn,
    tokens_out: result.tokensOut,
  }).then(undefined, (err: unknown) => {
    console.warn('[academy/qna] audit insert failed', err);
  });

  return NextResponse.json({
    ok: true,
    answer: result.answer,
    timestampSec: body.timestampSec,
    contextStart: 0, // proportional, sem segments
  });
}
