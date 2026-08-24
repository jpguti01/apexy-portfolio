import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { resolveCurrentDoctorId, checkTutorialOwnership } from '@/lib/academy/ownership';
import { getTutorialAnalytics } from '@/lib/academy/analytics';
import { ArrowLeft, Eye, CheckCircle2, Lightbulb, MessageCircleQuestion, TrendingDown, Sparkles } from 'lucide-react';

export const dynamic = 'force-dynamic';

type Params = Promise<{ slug: string }>;

type TutorialRow = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  duration_sec: number;
  doctor_id: string | null;
  published_at: string | null;
  archived_at: string | null;
};

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'agora';
  if (mins < 60) return `${mins}min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d`;
  return new Date(iso).toLocaleDateString('pt-BR');
}

export default async function DoctorStudioDrillDownPage({ params }: { params: Params }) {
  const { slug } = await params;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await sb.from('profiles').select('id, role').eq('user_id', user.id).single();
  const profileRow = profile as { id: string; role: string } | null;
  if (!profileRow || (profileRow.role !== 'doctor' && profileRow.role !== 'admin')) {
    redirect('/dashboard');
  }

  const sbAny = untyped(sb);
  const { data } = await sbAny
    .from('tutorials')
    .select('id, slug, title, description, duration_sec, doctor_id, published_at, archived_at')
    .eq('slug', slug)
    .maybeSingle();
  const tutorial = data as TutorialRow | null;
  if (!tutorial) notFound();

  // Ownership guard
  if (profileRow.role === 'doctor') {
    const currentDoctorId = await resolveCurrentDoctorId(sb, user.id);
    const own = checkTutorialOwnership({
      role: profileRow.role,
      currentDoctorId,
      tutorialDoctorId: tutorial.doctor_id,
    });
    if (!own.ok) notFound();
  }

  const analytics = await getTutorialAnalytics(sb, tutorial.id, tutorial.duration_sec);

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
      <header className="space-y-2">
        <Link href="/tutoriais" className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text-default">
          <ArrowLeft className="size-3" /> Voltar ao Studio
        </Link>
        <h1 className="font-syne text-2xl font-bold">{tutorial.title}</h1>
        {tutorial.description && <p className="text-sm text-text-muted">{tutorial.description}</p>}
        <div className="flex flex-wrap gap-2 text-xs text-text-muted">
          <span>Duração: {formatSec(tutorial.duration_sec)}</span>
          <span>·</span>
          <Link href={`/ajuda/v/${tutorial.slug}`} className="text-brand-primary hover:underline">
            Preview
          </Link>
          <span>·</span>
          <Link href={`/admin/academy/${tutorial.slug}/edit`} className="text-brand-primary hover:underline">
            Editar
          </Link>
        </div>
      </header>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard icon={<Eye className="size-4" />} label="Viewers" value={String(analytics.totalViewers)} />
        <KpiCard icon={<CheckCircle2 className="size-4" />} label="Concluíram" value={String(analytics.totalCompletions)} />
        <KpiCard icon={<TrendingDown className="size-4" />} label="Completion rate" value={`${analytics.completionRate}%`} />
        <KpiCard icon={<MessageCircleQuestion className="size-4" />} label="Perguntas Q&A" value={String(analytics.totalQnaQuestions)} />
      </div>

      {/* Drop-off por chapter */}
      <section className="rounded-2xl bg-[var(--material-card,rgba(255,255,255,0.03))] border border-[var(--color-border,rgba(255,255,255,0.1))] p-4 space-y-3">
        <header className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="font-syne text-lg font-bold flex items-center gap-2">
            <TrendingDown className="size-4 text-brand-primary" /> Drop-off por capítulo
          </h2>
          {analytics.chapterDropOff.length === 0 && (
            <p className="text-xs text-text-muted">Sem capítulos definidos. Gere via Apex no admin.</p>
          )}
        </header>
        {analytics.chapterDropOff.length > 0 ? (
          <div className="space-y-2">
            {analytics.chapterDropOff.map((ch) => {
              const isWorstDrop = ch.droppedPct === Math.max(...analytics.chapterDropOff.map((c) => c.droppedPct));
              return (
                <div key={ch.position} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">
                      {ch.position + 1}. {ch.title}
                      <span className="text-text-muted ml-2 font-mono">({formatSec(ch.start_sec)}–{formatSec(ch.end_sec)})</span>
                    </span>
                    <span className="tabular-nums text-text-muted">
                      {ch.reachedCount} viewers ({ch.reachedPct}%)
                      {ch.droppedPct > 0 && (
                        <span className={`ml-2 ${isWorstDrop ? 'text-orange-400 font-semibold' : 'text-red-400'}`}>
                          ↓ {ch.droppedPct}% saíram
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                    <div
                      className="h-full bg-brand-primary transition-all"
                      style={{ width: `${ch.reachedPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {analytics.chapterDropOff.some((c) => c.droppedPct > 20) && (
              <p className="text-xs text-orange-400 mt-3 italic inline-flex items-center gap-1.5">
                <Lightbulb className="size-3.5" />
                Capítulos com drop &gt; 20% — considere reformular ou explicar melhor o ponto.
              </p>
            )}
          </div>
        ) : null}
      </section>

      {/* Top Q&A insights */}
      <section className="rounded-2xl bg-[var(--material-card,rgba(255,255,255,0.03))] border border-[var(--color-border,rgba(255,255,255,0.1))] p-4 space-y-3">
        <header className="flex items-center gap-2">
          <h2 className="font-syne text-lg font-bold flex items-center gap-2">
            <MessageCircleQuestion className="size-4 text-brand-primary" /> Top perguntas dos viewers
          </h2>
        </header>
        {analytics.topQnaInsights.length === 0 ? (
          <p className="text-xs text-text-muted">Ninguém perguntou nada ainda. Bom sinal — ou paciente preguiçoso.</p>
        ) : (
          <ul className="space-y-3">
            {analytics.topQnaInsights.map((qa, i) => (
              <li key={i} className="rounded-xl bg-white/[0.02] border border-white/[0.04] p-3 space-y-1.5">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium">{qa.question}</p>
                  <div className="text-[10px] text-text-muted whitespace-nowrap font-mono shrink-0">
                    {qa.count}× · ~{formatSec(qa.avgTimestampSec)}
                  </div>
                </div>
                <p className="text-xs text-text-muted line-clamp-2 italic">
                  <Sparkles className="size-3 inline mr-1 text-brand-primary" />
                  {qa.exampleAnswer}
                </p>
              </li>
            ))}
          </ul>
        )}
        {analytics.topQnaInsights.some((q) => q.count >= 3) && (
          <p className="text-xs text-orange-400 italic inline-flex items-center gap-1.5">
            <Lightbulb className="size-3.5" />
            Perguntas que aparecem 3× ou mais são sinal claro de gap no vídeo — considere expandir esse ponto.
          </p>
        )}
      </section>

      {/* Recent viewers */}
      <section className="rounded-2xl bg-[var(--material-card,rgba(255,255,255,0.03))] border border-[var(--color-border,rgba(255,255,255,0.1))] p-4 space-y-3">
        <header>
          <h2 className="font-syne text-lg font-bold">Últimos viewers</h2>
        </header>
        {analytics.recentViewers.length === 0 ? (
          <p className="text-xs text-text-muted">Sem viewers ainda.</p>
        ) : (
          <ul className="divide-y divide-[var(--color-border,rgba(255,255,255,0.05))]">
            {analytics.recentViewers.map((v) => (
              <li key={v.profileId} className="flex items-center justify-between py-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="size-8 rounded-full bg-white/10 flex items-center justify-center text-xs font-semibold shrink-0">
                    {(v.name ?? '?').slice(0, 2).toUpperCase()}
                  </div>
                  <span className="text-sm truncate">{v.name ?? 'Sem nome'}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-text-muted tabular-nums">
                  <span>{v.maxPctWatched}%</span>
                  {v.completed && <CheckCircle2 className="size-3 text-green-400" />}
                  <span>{timeAgo(v.lastWatchedAt)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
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
