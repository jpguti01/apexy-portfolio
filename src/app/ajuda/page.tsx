import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Check, Folder, Lightbulb, Play, Star } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { TutorialCard } from '@/components/academy/tutorial-card';

type TutorialRow = {
  id: string;
  slug: string;
  title: string;
  duration_sec: number;
  bunny_thumbnail_url: string | null;
  audience: 'patient' | 'doctor' | 'both';
  kind: 'long_form' | 'quick_tip';
  is_essential: boolean;
};

type ViewRow = {
  tutorial_id: string;
  completed_at: string | null;
};

export const dynamic = 'force-dynamic';

export default async function AjudaPage() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await sb
    .from('profiles').select('id, role').eq('user_id', user.id).single();
  const profileTyped = profile as { id: string; role: string } | null;
  if (!profileTyped) redirect('/login');

  const role = profileTyped.role;
  const audienceFilter: ('patient' | 'doctor' | 'both')[] =
    role === 'admin' ? ['patient', 'doctor', 'both']
    : role === 'doctor' ? ['doctor', 'both']
    : ['patient', 'both'];

  const sbAny = untyped(sb);
  const { data: tutorialsData } = await sbAny
    .from('tutorials')
    .select('id, slug, title, duration_sec, bunny_thumbnail_url, audience, kind, is_essential')
    .not('published_at', 'is', null)
    .is('archived_at', null)
    .in('audience', audienceFilter)
    .order('is_essential', { ascending: false })
    .order('published_at', { ascending: false });
  const tutorials = (tutorialsData as TutorialRow[] | null) ?? [];

  const { data: viewsData } = await sbAny
    .from('tutorial_views')
    .select('tutorial_id, completed_at')
    .eq('user_profile_id', profileTyped.id);
  const watched = new Set(
    ((viewsData as ViewRow[] | null) ?? [])
      .filter((v) => v.completed_at !== null)
      .map((v) => v.tutorial_id),
  );

  const essentials = tutorials.filter((t) => t.is_essential && t.kind === 'long_form');
  const longForm = tutorials.filter((t) => !t.is_essential && t.kind === 'long_form');
  const quickTips = tutorials.filter((t) => t.kind === 'quick_tip');

  return (
    <main className="mx-auto max-w-5xl space-y-8 p-6">
      <header>
        <h1 className="font-syne text-3xl font-bold">Central de Ajuda</h1>
        <p className="text-sm text-text-muted mt-1">
          Vídeos curtos sobre como usar a Apex.
        </p>
      </header>

      {essentials.length > 0 && (
        <section>
          <h2 className="font-syne text-lg font-semibold mb-3 inline-flex items-center gap-2">
            <Star className="size-4 text-brand-primary" fill="currentColor" /> Tutoriais essenciais
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {essentials.map((t) => (
              <TutorialCard
                key={t.id}
                slug={t.slug}
                title={t.title}
                duration_sec={t.duration_sec}
                thumbnail={t.bunny_thumbnail_url}
                watched={watched.has(t.id)}
              />
            ))}
          </div>
        </section>
      )}

      {longForm.length > 0 && (
        <section>
          <h2 className="font-syne text-lg font-semibold mb-3 inline-flex items-center gap-2">
            <Folder className="size-4 text-brand-primary" /> Por menu
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {longForm.map((t) => (
              <TutorialCard
                key={t.id}
                slug={t.slug}
                title={t.title}
                duration_sec={t.duration_sec}
                thumbnail={t.bunny_thumbnail_url}
                watched={watched.has(t.id)}
              />
            ))}
          </div>
        </section>
      )}

      {quickTips.length > 0 && (
        <section>
          <h2 className="font-syne text-lg font-semibold mb-3 inline-flex items-center gap-2">
            <Lightbulb className="size-4 text-brand-primary" /> Quick tips
          </h2>
          <ul className="space-y-1">
            {quickTips.map((t) => (
              <li key={t.id}>
                <Link
                  href={`/ajuda/v/${t.slug}`}
                  className="flex items-center gap-2 px-2 py-1.5 rounded text-sm hover:bg-[var(--material-control)]"
                >
                  <Play className="size-3.5 text-brand-primary" />
                  <span className="flex-1">{t.title}</span>
                  {watched.has(t.id) && <Check className="size-3.5 text-brand-primary" />}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tutorials.length === 0 && (
        <div className="rounded-card border border-[var(--color-border)] p-6 text-center">
          <p className="text-sm font-medium text-text-primary">Nenhum tutorial publicado para este perfil.</p>
          <Link href="/dashboard" className="mt-3 inline-block text-sm text-brand-primary hover:underline">
            Voltar ao painel
          </Link>
        </div>
      )}
    </main>
  );
}
