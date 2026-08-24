import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';

export const dynamic = 'force-dynamic';

type Params = Promise<{ slug: string }>;

export async function GET(_req: Request, { params }: { params: Params }): Promise<NextResponse> {
  const { slug } = await params;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const sbAny = untyped(sb);

  const tutRes = await sbAny
    .from('tutorials')
    .select('id, slug, title, duration_sec, bunny_thumbnail_url, published_at, archived_at')
    .eq('slug', slug)
    .maybeSingle();
  const tutorial = tutRes.data as {
    id: string; slug: string; title: string; duration_sec: number;
    bunny_thumbnail_url: string | null; published_at: string | null; archived_at: string | null;
  } | null;
  if (!tutorial || !tutorial.published_at || tutorial.archived_at) {
    return NextResponse.json({ error: 'not found' }, { status: 404 });
  }

  const chRes = await sbAny
    .from('tutorial_chapters')
    .select('slug, title, start_sec')
    .eq('tutorial_id', tutorial.id)
    .order('position', { ascending: true });
  const chapters = (chRes.data as { slug: string; title: string; start_sec: number }[] | null) ?? [];

  return NextResponse.json({
    slug: tutorial.slug,
    title: tutorial.title,
    duration_sec: tutorial.duration_sec,
    thumbnail: tutorial.bunny_thumbnail_url,
    chapters,
  }, {
    headers: { 'Cache-Control': 'private, max-age=300' },
  });
}
