import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { upsertTutorialView, type ViewSource } from '@/lib/academy/views';

export const dynamic = 'force-dynamic';

export async function POST(req: Request): Promise<NextResponse> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { data: profile } = await sb.from('profiles').select('id').eq('user_id', user.id).single();
  if (!profile) return NextResponse.json({ error: 'profile not found' }, { status: 404 });
  const profileId = (profile as { id: string }).id;

  let body: {
    tutorialId?: string;
    watchedSec?: number;
    positionSec?: number;
    source?: ViewSource;
  };
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: 'invalid body' }, { status: 400 }); }

  if (!body.tutorialId || typeof body.watchedSec !== 'number') {
    return NextResponse.json({ error: 'tutorialId and watchedSec required' }, { status: 400 });
  }

  const sbAny = untyped(sb);
  const tutRes = await sbAny
    .from('tutorials')
    .select('id, duration_sec, doctor_id')
    .eq('id', body.tutorialId)
    .maybeSingle();
  const tutorial = tutRes.data as {
    id: string; duration_sec: number; doctor_id: string | null;
  } | null;
  if (!tutorial) return NextResponse.json({ error: 'tutorial not found' }, { status: 404 });

  const pct = tutorial.duration_sec > 0
    ? Math.min(100, Math.round((body.watchedSec / tutorial.duration_sec) * 100))
    : 0;

  const result = await upsertTutorialView({
    supabase: sb,
    profileId,
    tutorialId: tutorial.id,
    pct,
    source: body.source ?? 'storage_progress',
    positionSec: body.positionSec ?? body.watchedSec,
  });

  // ENGAGEMENT HOOKS — disparados só na primeira completion (idempotente)
  let tokenAwarded: number | undefined;
  let achievementsUnlocked: number | undefined;
  if (result.isNewCompletion) {
    // Bump completion_count + view_count
    try {
      const sbAdmin = (await import('@/lib/supabase/server')).createAdminClient();
      const adminAny = sbAdmin as unknown as {
        from: (t: string) => {
          select: (c: string) => {
            eq: (col: string, val: unknown) => {
              maybeSingle: () => Promise<{ data: { view_count: number; completion_count: number } | null }>;
            };
          };
          update: (d: Record<string, unknown>) => { eq: (col: string, val: unknown) => Promise<unknown> };
        };
      };
      const curr = await adminAny.from('tutorials').select('view_count, completion_count').eq('id', tutorial.id).maybeSingle();
      const v = curr.data ?? { view_count: 0, completion_count: 0 };
      await adminAny.from('tutorials').update({
        view_count: (v.view_count ?? 0) + 1,
        completion_count: (v.completion_count ?? 0) + 1,
      }).eq('id', tutorial.id);
    } catch (err) {
      console.warn('[academy/progress] counter bump failed', err);
    }

    try {
      // Resolve patient_id (engagement engine usa patient_id, não profile_id)
      const { data: patientRow } = await sbAny
        .from('patients')
        .select('id')
        .eq('profile_id', profileId)
        .maybeSingle();
      const patientId = (patientRow as { id?: string } | null)?.id;

      if (patientId) {
        // Token award (gated por feature flag em earnTokens)
        try {
          const { earnTokens } = await import('@/lib/tokens/earn');
          const earnRes = await earnTokens(patientId, 'tutorial_watched', {
            sourceKind: 'tutorial',
            sourceId: tutorial.id,
          });
          if (earnRes.ok) tokenAwarded = earnRes.delta;
        } catch (err) {
          console.warn('[academy/progress] token award failed', err);
        }

        // Achievements check (fire-and-forget pra não bloquear resposta)
        try {
          const { checkAchievements } = await import('@/lib/achievements/check');
          const unlocked = await checkAchievements(sb, patientId, ['discovery', 'journey', 'platform']);
          achievementsUnlocked = Array.isArray(unlocked) ? unlocked.length : undefined;
        } catch (err) {
          console.warn('[academy/progress] achievement check failed', err);
        }
      }
    } catch (err) {
      console.warn('[academy/progress] engagement hooks failed', err);
    }
  }

  return NextResponse.json({
    ok: true,
    isNewCompletion: result.isNewCompletion,
    maxPctAfter: result.maxPctAfter,
    lastPositionSec: result.lastPositionSec,
    tokenAwarded,
    achievementsUnlocked,
  });
}
