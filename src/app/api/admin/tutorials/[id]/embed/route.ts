import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { generateTutorialEmbedding } from '@/lib/academy/embeddings';

export const dynamic = 'force-dynamic';

type Params = Promise<{ id: string }>;

export async function POST(_req: Request, { params }: { params: Params }) {
  const { id } = await params;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { data: profile } = await sb.from('profiles').select('role').eq('user_id', user.id).single();
  if ((profile as { role: string } | null)?.role !== 'admin') {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  const sbAny = untyped(sb);
  const { data: tRow } = await sbAny.from('tutorials').select('title, description, keywords').eq('id', id).single();
  const t = tRow as { title: string; description: string | null; keywords: string[] | null } | null;
  if (!t) return NextResponse.json({ error: 'not found' }, { status: 404 });

  try {
    const embedding = await generateTutorialEmbedding({
      title: t.title,
      description: t.description,
      keywords: t.keywords ?? [],
    });
    await sbAny.from('tutorials').update({ embedding, updated_at: new Date().toISOString() }).eq('id', id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'embedding error' },
      { status: 500 }
    );
  }
}
