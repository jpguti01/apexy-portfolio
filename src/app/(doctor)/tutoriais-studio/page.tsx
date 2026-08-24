import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { resolveCurrentDoctorId } from '@/lib/academy/ownership';
import { Plus, Eye, CheckCircle2, MessageCircleQuestion, BarChart3 } from 'lucide-react';

export const dynamic = 'force-dynamic';

type TutorialRow = {
  id: string;
  slug: string;
  title: string;
  kind: string;
  audience: string;
  duration_sec: number;
  view_count: number;
  completion_count: number;
  published_at: string | null;
  archived_at: string | null;
  required_tier: string;
  created_at: string;
};

export default async function DoctorStudioPage() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await sb.from('profiles').select('id, role').eq('user_id', user.id).single();
  const profileRow = profile as { id: string; role: string } | null;
  if (!profileRow || (profileRow.role !== 'doctor' && profileRow.role !== 'admin')) {
    redirect('/dashboard');
  }

  const sbAny = untyped(sb);
  let q = sbAny
    .from('tutorials')
    .select('id, slug, title, kind, audience, duration_sec, view_count, completion_count, published_at, archived_at, required_tier, created_at')
    .order('created_at', { ascending: false });

  if (profileRow.role === 'doctor') {
    const currentDoctorId = await resolveCurrentDoctorId(sb, user.id);
    if (!currentDoctorId) {
      return (
        <main className="mx-auto max-w-5xl p-6">
          <h1 className="font-syne text-2xl font-bold mb-4">Studio</h1>
          <p className="text-sm text-text-muted">Você precisa ter um perfil de profissional configurado.</p>
        </main>
      );
    }
    q = q.eq('doctor_id', currentDoctorId);
  }

  const { data } = await q;
  const tutorials = (data as TutorialRow[] | null) ?? [];

  // Q&A counts por tutorial
  const ids = tutorials.map((t) => t.id);
  const qnaMap = new Map<string, number>();
  if (ids.length > 0) {
    const qnaRes = await sbAny.from('tutorial_qna_logs').select('tutorial_id').in('tutorial_id', ids);
    for (const r of (qnaRes.data as { tutorial_id: string }[] | null) ?? []) {
      qnaMap.set(r.tutorial_id, (qnaMap.get(r.tutorial_id) ?? 0) + 1);
    }
  }
  // Aggregate stats
  const totalViews = tutorials.reduce((s, t) => s + (t.view_count ?? 0), 0);
  const totalCompletions = tutorials.reduce((s, t) => s + (t.completion_count ?? 0), 0);
  const avgCompletionRate = totalViews > 0 ? Math.round((totalCompletions / totalViews) * 100) : 0;
  const totalQna = Array.from(qnaMap.values()).reduce((a, b) => a + b, 0);

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
      <header className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-syne text-3xl font-bold">Studio</h1>
          <p className="text-sm text-text-muted">Seus tutoriais Apex Academy + analytics</p>
        </div>
        <Link
          href="/admin/academy/new"
          className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary px-4 py-2 text-sm font-semibold text-black"
        >
          <Plus className="size-4" /> Novo tutorial
        </Link>
      </header>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard icon={<BarChart3 className="size-4" />} label="Tutoriais" value={String(tutorials.length)} />
        <KpiCard icon={<Eye className="size-4" />} label="Views totais" value={String(totalViews)} />
        <KpiCard icon={<CheckCircle2 className="size-4" />} label="Completion rate" value={`${avgCompletionRate}%`} />
        <KpiCard icon={<MessageCircleQuestion className="size-4" />} label="Q&A recebidos" value={String(totalQna)} />
      </div>

      {/* Lista */}
      {tutorials.length === 0 ? (
        <div className="rounded-2xl bg-[var(--material-card,rgba(255,255,255,0.03))] border border-[var(--color-border,rgba(255,255,255,0.1))] p-8 text-center">
          <p className="text-sm text-text-muted mb-3">Você ainda não criou tutoriais.</p>
          <Link
            href="/admin/academy/new"
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary px-4 py-2 text-sm font-semibold text-black"
          >
            <Plus className="size-4" /> Criar primeiro tutorial
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[var(--color-border,rgba(255,255,255,0.1))]">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-text-muted text-xs uppercase tracking-wider bg-white/[0.02]">
                <th className="p-3">Tutorial</th>
                <th className="p-3 text-right">Views</th>
                <th className="p-3 text-right">Completion</th>
                <th className="p-3 text-right">Q&amp;A</th>
                <th className="p-3">Status</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {tutorials.map((t) => {
                const completionRate = t.view_count > 0 ? Math.round((t.completion_count / t.view_count) * 100) : 0;
                const qnaCount = qnaMap.get(t.id) ?? 0;
                return (
                  <tr key={t.id} className="border-t border-[var(--color-border,rgba(255,255,255,0.08))] hover:bg-white/[0.02]">
                    <td className="p-3">
                      <Link href={`/admin/academy/${t.slug}/edit`} className="hover:text-brand-primary">
                        <div className="font-medium">{t.title}</div>
                        <div className="text-xs text-text-muted">
                          {t.kind} · {t.audience} · {Math.floor(t.duration_sec / 60)}:{String(t.duration_sec % 60).padStart(2, '0')}
                          {t.required_tier !== 'free' && (
                            <> · <span className="text-brand-primary uppercase">{t.required_tier}</span></>
                          )}
                        </div>
                      </Link>
                    </td>
                    <td className="p-3 text-right tabular-nums">{t.view_count}</td>
                    <td className="p-3 text-right tabular-nums">
                      {t.completion_count}{' '}
                      <span className="text-text-muted text-xs">({completionRate}%)</span>
                    </td>
                    <td className="p-3 text-right tabular-nums">{qnaCount}</td>
                    <td className="p-3">
                      {t.archived_at ? (
                        <span className="text-red-400 text-xs">archived</span>
                      ) : t.published_at ? (
                        <span className="text-green-400 text-xs">published</span>
                      ) : (
                        <span className="text-text-muted text-xs">draft</span>
                      )}
                    </td>
                    <td className="p-3 text-right space-x-2">
                      <Link href={`/tutoriais/${t.slug}`} className="text-xs text-brand-primary hover:underline">
                        Analytics
                      </Link>
                      <Link href={`/ajuda/v/${t.slug}`} className="text-xs text-text-muted hover:underline">
                        Preview
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

function KpiCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-[var(--material-card,rgba(255,255,255,0.03))] border border-[var(--color-border,rgba(255,255,255,0.1))] p-4">
      <div className="flex items-center gap-2 text-xs text-text-muted uppercase tracking-wider">
        {icon} {label}
      </div>
      <div className="mt-1 font-syne text-2xl font-bold tabular-nums">{value}</div>
    </div>
  );
}
