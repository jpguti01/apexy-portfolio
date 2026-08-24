// src/app/api/marketplace/track-view/route.ts
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { isBot } from '@/lib/marketplace/bot-detect';

const Body = z.object({
  content_kind: z.enum(['blog','portfolio','recipe','workout','lesson','short','profile']),
  content_id: z.string().uuid(),
  doctor_id: z.string().uuid(),
  utm_source: z.string().nullable().optional(),
  utm_medium: z.string().nullable().optional(),
  utm_campaign: z.string().nullable().optional(),
});

export async function POST(req: Request) {
  const ua = req.headers.get('user-agent');
  if (isBot(ua)) {
    return new NextResponse(null, { status: 204 });
  }

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 });
  }

  // Cookie session id (já setado pelo middleware nas rotas públicas)
  const sessionId = req.headers.get('cookie')
    ?.split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith('apx_session_id='))
    ?.slice('apx_session_id='.length);

  if (!sessionId || sessionId.length < 8) {
    // Sem session id — provavelmente request direta sem passar pelo middleware
    return new NextResponse(null, { status: 204 });
  }

  // Logged user (se houver) — preenche viewer_profile
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  let viewerProfile: string | null = null;
  if (auth.user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', auth.user.id)
      .maybeSingle();
    viewerProfile = profile?.id ?? null;
  }

  // Insere view via admin (RLS de mpv permite anon INSERT, mas service role é mais simples)
  const admin = createAdminClient();
  await admin.from('marketplace_post_views').insert({
    content_kind: body.content_kind,
    content_id: body.content_id,
    doctor_id: body.doctor_id,
    viewer_session: sessionId,
    viewer_profile: viewerProfile,
    utm_source: body.utm_source ?? null,
    utm_medium: body.utm_medium ?? null,
    utm_campaign: body.utm_campaign ?? null,
  });

  return new NextResponse(null, { status: 204 });
}
