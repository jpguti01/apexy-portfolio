import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { TutorialCard } from '@/components/academy/tutorial-card';

type Params = Promise<{ menu: string }>;

export const dynamic = 'force-dynamic';

const MENU_TO_ROUTE_PATTERNS: Record<string, string[]> = {
  agenda: ['/agenda', '/agenda/*'],
  pacientes: ['/pacientes', '/pacientes/*'],
  prescricoes: ['/prescricoes', '/prescricoes/*'],
  financeiro: ['/financeiro', '/financeiro/*'],
  marketplace: ['/marketplace', '/marketplace/*'],
  dashboard: ['/dashboard'],
  hoje: ['/hoje'],
  nutricao: ['/nutricao'],
};

export default async function MenuFilteredPage({ params }: { params: Params }) {
  const { menu } = await params;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await sb.from('profiles').select('id, role').eq('user_id', user.id).single();
  const role = (profile as { role: string } | null)?.role ?? 'patient';
  const audienceFilter: ('patient'|'doctor'|'both')[] =
    role === 'admin' ? ['patient', 'doctor', 'both']
    : role === 'doctor' ? ['doctor', 'both']
    : ['patient', 'both'];

  const patterns = MENU_TO_ROUTE_PATTERNS[menu] ?? [];
  const sbAny = untyped(sb);
  let q = sbAny
    .from('tutorials')
    .select('id, slug, title, duration_sec, bunny_thumbnail_url')
    .not('published_at', 'is', null)
    .is('archived_at', null)
    .in('audience', audienceFilter);
  if (patterns.length > 0) q = q.overlaps('route_match', patterns);
  q = q.order('is_essential', { ascending: false }).order('published_at', { ascending: false });

  const { data: tutorialsData } = await q;
  const tutorials = (tutorialsData as Array<{
    id: string; slug: string; title: string; duration_sec: number; bunny_thumbnail_url: string | null;
  }> | null) ?? [];

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <header className="space-y-1">
        <Link href="/ajuda" className="text-xs text-text-muted hover:underline">← Voltar à Central de Ajuda</Link>
        <h1 className="font-syne text-3xl font-bold capitalize">Tutoriais — {menu}</h1>
      </header>
      {tutorials.length === 0 ? (
        <p className="text-text-muted">Nenhum tutorial pra esse menu ainda.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {tutorials.map((t) => (
            <TutorialCard
              key={t.id}
              slug={t.slug}
              title={t.title}
              duration_sec={t.duration_sec}
              thumbnail={t.bunny_thumbnail_url}
            />
          ))}
        </div>
      )}
    </main>
  );
}
