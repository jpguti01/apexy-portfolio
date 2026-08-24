import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';

const Body = z.object({
  content_kind: z.enum([
    'blog',
    'portfolio',
    'recipe',
    'workout',
    'lesson',
    'short',
    'profile',
  ]),
  content_id: z.string().uuid(),
  channel: z.enum([
    'instagram',
    'whatsapp',
    'linkedin',
    'x',
    'copy_link',
    'native',
    'download_image',
  ]),
});

export async function POST(req: Request) {
  const { profile } = await requirePortal('doctor');

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: doctor } = await admin
    .from('doctors')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle();

  if (!doctor) {
    return NextResponse.json({ error: 'no_doctor_row' }, { status: 412 });
  }

  const { error } = await admin.from('marketplace_share_events').insert({
    doctor_id: doctor.id as string,
    content_kind: body.content_kind,
    content_id: body.content_id,
    channel: body.channel,
  });

  if (error) {
    return NextResponse.json(
      { error: 'insert_failed', detail: error.message },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
