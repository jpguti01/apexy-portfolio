import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { verifyWebhookSignature, parseProgressWebhook } from '@/lib/bunny';
import { upsertTutorialView } from '@/lib/academy/views';

export const dynamic = 'force-dynamic';

export async function POST(req: Request): Promise<NextResponse> {
  const sig = req.headers.get('Bunny-Signature') ?? req.headers.get('x-bunny-signature') ?? '';
  const rawBody = await req.text();

  if (!verifyWebhookSignature(rawBody, sig)) {
    // Bunny will retry — return 401 explicitly
    return NextResponse.json({ error: 'invalid signature' }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'invalid json' }, { status: 400 });
  }

  const event = parseProgressWebhook(payload);
  if (!event || !event.userId) {
    // Missing required fields — ack so Bunny stops retrying
    return NextResponse.json({ ok: true, skipped: 'missing fields' });
  }

  const sb = createAdminClient();
  const sbAny = sb as unknown as {
    from: (t: string) => {
      select: (cols: string) => {
        eq: (col: string, val: unknown) => {
          maybeSingle: () => Promise<{ data: unknown; error: unknown }>;
        };
      };
    };
  };

  // Lookup tutorial by bunny_video_id
  const tutorialRes = await sbAny
    .from('tutorials')
    .select('id')
    .eq('bunny_video_id', event.videoId)
    .maybeSingle();
  const tutorial = tutorialRes.data as { id: string } | null;
  if (!tutorial) {
    return NextResponse.json({ ok: true, skipped: 'tutorial not found' });
  }

  // userId comes from custom param in signed URL — it's the profile id
  const profileRes = await sbAny
    .from('profiles')
    .select('id')
    .eq('id', event.userId)
    .maybeSingle();
  const profile = profileRes.data as { id: string } | null;
  if (!profile) {
    return NextResponse.json({ ok: true, skipped: 'profile not found' });
  }

  await upsertTutorialView({
    supabase: sb,
    profileId: profile.id,
    tutorialId: tutorial.id,
    pct: event.pct,
    source: 'bunny_webhook',
  });

  return NextResponse.json({ ok: true });
}
