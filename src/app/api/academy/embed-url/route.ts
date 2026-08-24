import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { getSignedEmbedUrl } from '@/lib/bunny';
import {
  createVideoReadUrl,
  getThumbnailPublicUrl,
  TUTORIAL_THUMBS_BUCKET,
  VIDEO_SIGNED_URL_TTL_SEC,
} from '@/lib/academy/storage';
import { getResumePosition } from '@/lib/academy/views';
import { resolveCurrentUserTier, userHasRequiredTier } from '@/lib/academy/ownership';

export const dynamic = 'force-dynamic';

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

  let body: { tutorialId?: string };
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: 'invalid body' }, { status: 400 }); }

  if (!body.tutorialId) {
    return NextResponse.json({ error: 'tutorialId required' }, { status: 400 });
  }

  const sbAny = untyped(sb);
  const tutRes = await sbAny
    .from('tutorials')
    .select('id, bunny_video_id, video_path, thumbnail_path, transcript_vtt, audience, required_tier, doctor_id, published_at, archived_at')
    .eq('id', body.tutorialId)
    .maybeSingle();
  const tutorial = tutRes.data as {
    id: string;
    bunny_video_id: string | null;
    video_path: string | null;
    thumbnail_path: string | null;
    transcript_vtt: string | null;
    audience: string;
    required_tier: 'free' | 'pro' | 'master';
    doctor_id: string | null;
    published_at: string | null;
    archived_at: string | null;
  } | null;

  if (!tutorial) return NextResponse.json({ error: 'tutorial not found' }, { status: 404 });

  // Audience + lifecycle (admin bypassa)
  if (profileTyped.role !== 'admin') {
    if (!tutorial.published_at || tutorial.archived_at) {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    }
    if (tutorial.audience !== 'both' && tutorial.audience !== profileTyped.role) {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    }

    // Tier gate — patient/doctor precisa ter pelo menos o required_tier
    if (tutorial.required_tier !== 'free') {
      const userTier = await resolveCurrentUserTier(sb, profileTyped.id, profileTyped.role);
      if (!userHasRequiredTier(userTier, tutorial.required_tier)) {
        return NextResponse.json(
          { error: 'tier_required', requiredTier: tutorial.required_tier, userTier },
          { status: 403 }
        );
      }
    }
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const thumbnailUrl = tutorial.thumbnail_path
    ? getThumbnailPublicUrl(supabaseUrl, tutorial.thumbnail_path)
    : null;

  const resume = await getResumePosition(sb, profileTyped.id, tutorial.id);

  // Prefer Supabase Storage when video_path is set
  if (tutorial.video_path) {
    const signed = await createVideoReadUrl(sb, tutorial.video_path, VIDEO_SIGNED_URL_TTL_SEC);
    if ('error' in signed) {
      return NextResponse.json({ error: signed.error }, { status: 500 });
    }
    return NextResponse.json({
      provider: 'supabase',
      url: signed.url,
      expiresAt: signed.expiresAt,
      thumbnailUrl,
      hasVtt: !!tutorial.transcript_vtt,
      resume: resume ?? null,
      bucket: TUTORIAL_THUMBS_BUCKET,
    });
  }

  // Legacy fallback: Bunny iframe signed URL
  if (tutorial.bunny_video_id) {
    try {
      const url = getSignedEmbedUrl(tutorial.bunny_video_id, profileTyped.id);
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
      return NextResponse.json({
        provider: 'bunny',
        url,
        expiresAt,
        thumbnailUrl,
        hasVtt: false,
        resume: resume ?? null,
      });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : 'bunny config missing' },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ error: 'no video source configured' }, { status: 500 });
}
