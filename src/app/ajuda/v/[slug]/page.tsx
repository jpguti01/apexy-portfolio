import Link from 'next/link';
import { redirect, notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { TutorialPlayerWrapper } from './player-wrapper';

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<{ t?: string }>;

export const dynamic = 'force-dynamic';

export default async function PlayerPage({
  params, searchParams,
}: { params: Params; searchParams: SearchParams }) {
  const { slug } = await params;
  const { t: tParam } = await searchParams;

  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/login');

  const sbAny = untyped(sb);
  const tutRes = await sbAny
    .from('tutorials')
    .select('id, slug, title, description, duration_sec, audience, published_at, archived_at')
    .eq('slug', slug)
    .maybeSingle();
  const tutorial = tutRes.data as {
    id: string; slug: string; title: string; description: string | null;
    duration_sec: number; audience: 'patient' | 'doctor' | 'both';
    published_at: string | null; archived_at: string | null;
  } | null;
  if (!tutorial || !tutorial.published_at || tutorial.archived_at) notFound();

  const { data: chRows } = await sbAny
    .from('tutorial_chapters')
    .select('slug, title, start_sec')
    .eq('tutorial_id', tutorial.id)
    .order('position', { ascending: true });
  const chapters = (chRows as { slug: string; title: string; start_sec: number }[] | null) ?? [];

  const initialT = tParam ? Number(tParam) : undefined;

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <Link href="/ajuda" className="text-xs text-text-muted hover:underline">← Voltar</Link>
      <h1 className="font-syne text-2xl font-bold">{tutorial.title}</h1>
      {tutorial.description && (
        <p className="text-sm text-text-muted">{tutorial.description}</p>
      )}
      <TutorialPlayerWrapper
        tutorialId={tutorial.id}
        tutorialTitle={tutorial.title}
        duration_sec={tutorial.duration_sec}
        chapters={chapters}
        initialT={initialT && Number.isFinite(initialT) ? initialT : undefined}
      />
    </main>
  );
}
