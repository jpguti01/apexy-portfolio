import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Star } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';

type TutorialRow = {
  id: string; slug: string; title: string; kind: string; audience: string;
  is_essential: boolean; published_at: string | null; archived_at: string | null;
  created_at: string;
};

export const dynamic = 'force-dynamic';

export default async function AdminAcademyPage() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/login');
  const { data: profile } = await sb.from('profiles').select('role').eq('user_id', user.id).single();
  if ((profile as { role: string } | null)?.role !== 'admin') redirect('/dashboard');

  const sbAny = untyped(sb);
  const { data } = await sbAny
    .from('tutorials')
    .select('id, slug, title, kind, audience, is_essential, published_at, archived_at, created_at')
    .order('created_at', { ascending: false });
  const tutorials = (data as TutorialRow[] | null) ?? [];

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <header className="flex items-center justify-between">
        <h1 className="font-syne text-2xl font-bold">Academy — Tutoriais</h1>
        <div className="flex gap-2">
          <Link href="/admin/academy/gaps" className="text-xs px-3 py-1.5 rounded-full border border-[var(--color-border)] hover:bg-[var(--material-control)]">
            Gaps
          </Link>
          <Link href="/admin/academy/new" className="text-xs px-3 py-1.5 rounded-full bg-brand-primary text-black font-semibold hover:opacity-90">
            + Novo
          </Link>
        </div>
      </header>

      {tutorials.length === 0 ? (
        <p className="text-text-muted">Nenhum tutorial criado ainda.</p>
      ) : (
        <table className="w-full text-sm apex-card">
          <thead>
            <tr className="text-left text-text-muted text-xs uppercase tracking-wider">
              <th className="p-3">Slug</th>
              <th className="p-3">Título</th>
              <th className="p-3">Audience</th>
              <th className="p-3">Kind</th>
              <th className="p-3">Status</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {tutorials.map((t) => (
              <tr key={t.id} className="border-t border-[var(--color-border)]">
                <td className="p-3 font-mono text-xs">{t.slug}</td>
                <td className="p-3">
                  <span className="inline-flex items-center gap-2">
                    {t.title}
                    {t.is_essential && <Star size={13} className="text-brand-primary" fill="currentColor" aria-label="Essencial" />}
                  </span>
                </td>
                <td className="p-3">{t.audience}</td>
                <td className="p-3">{t.kind}</td>
                <td className="p-3">
                  {t.archived_at ? <span className="text-red-400">archived</span>
                    : t.published_at ? <span className="text-green-400">published</span>
                    : <span className="text-text-muted">draft</span>}
                </td>
                <td className="p-3 text-right">
                  <Link href={`/admin/academy/${t.slug}/edit`} className="text-brand-primary text-xs hover:underline">
                    Editar
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
