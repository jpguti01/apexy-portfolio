import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/server';
import { requireUserApi } from '@/lib/auth/require';
import { registerVideo } from '@/lib/marketplace/videos';

const Body = z.object({
  kind: z.enum(['lesson', 'short']),
  title: z.string().min(3).max(120),
  description: z.string().max(2000).nullable().optional(),
  cover_url: z.string().url().nullable().optional(),
  storage_path: z.string().min(1),
  thumbnail_url: z.string().url().nullable().optional(),
  duration_seconds: z.number().int().min(1).max(14400).nullable().optional(),
  file_size_bytes: z.number().int().min(1).max(5368709120).nullable().optional(),
  width_px: z.number().int().nullable().optional(),
  height_px: z.number().int().nullable().optional(),
  tag_slugs: z.array(z.string()).optional(),
});

export async function POST(req: Request) {
  const auth = await requireUserApi();
  if (!auth.ok) {
    return NextResponse.json({ error: 'unauthorized' }, { status: auth.status });
  }
  const { profile } = auth.ctx;
  const supabase = createAdminClient();

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch (e) {
    return NextResponse.json({ error: 'invalid_body', details: String(e) }, { status: 400 });
  }

  try {
    const result = await registerVideo(supabase, profile.id, {
      kind: body.kind,
      title: body.title,
      description: body.description ?? null,
      cover_url: body.cover_url ?? null,
      storage_path: body.storage_path,
      thumbnail_url: body.thumbnail_url ?? null,
      duration_seconds: body.duration_seconds ?? null,
      file_size_bytes: body.file_size_bytes ?? null,
      width_px: body.width_px ?? null,
      height_px: body.height_px ?? null,
      tag_slugs: body.tag_slugs ?? [],
    }, {
      faixa: profile.role === 'patient' ? 'community' : 'expert',
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'failed' }, { status: 500 });
  }
}
