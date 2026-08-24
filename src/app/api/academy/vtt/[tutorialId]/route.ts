import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';

export const dynamic = 'force-dynamic';

type Params = Promise<{ tutorialId: string }>;

/**
 * GET /api/academy/vtt/[tutorialId]
 * Serves transcript_vtt as text/vtt. Used by <track> tag in TutorialPlayer.
 */
export async function GET(_req: Request, { params }: { params: Params }): Promise<Response> {
  const { tutorialId } = await params;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return new NextResponse('unauthorized', { status: 401 });

  const sbAny = untyped(sb);
  const tutRes = await sbAny
    .from('tutorials')
    .select('transcript_vtt, audience, published_at, archived_at')
    .eq('id', tutorialId)
    .maybeSingle();
  const tutorial = tutRes.data as {
    transcript_vtt: string | null;
    audience: string;
    published_at: string | null;
    archived_at: string | null;
  } | null;

  if (!tutorial || !tutorial.transcript_vtt) {
    return new NextResponse('not found', { status: 404 });
  }

  return new NextResponse(tutorial.transcript_vtt, {
    status: 200,
    headers: {
      'Content-Type': 'text/vtt; charset=utf-8',
      'Cache-Control': 'private, max-age=3600',
    },
  });
}
