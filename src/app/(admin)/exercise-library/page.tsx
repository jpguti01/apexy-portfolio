import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { Sparkles, Plus, CheckCircle2, XCircle, Clock, TrendingUp } from 'lucide-react';
import { BulkGenerateForm } from './_components/bulk-generate-form';
import { ReviewQueue } from './_components/review-queue';

export const dynamic = 'force-dynamic';

export default async function AdminExerciseLibraryPage() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/login');
  const { data: profile } = await sb.from('profiles').select('role').eq('user_id', user.id).single();
  if ((profile as { role?: string } | null)?.role !== 'admin') redirect('/dashboard');

  const sbAny = untyped(sb);

  // Buckets
  const buckets: Record<string, number> = {
    human_authored: 0, ai_pending: 0, ai_approved: 0, ai_edited: 0, ai_rejected: 0,
  };
  const allRes = await sbAny
    .from('exercise_library')
    .select('ai_review_status')
    .is('doctor_id', null);
  for (const r of (allRes.data as { ai_review_status: string }[] | null) ?? []) {
    buckets[r.ai_review_status] = (buckets[r.ai_review_status] ?? 0) + 1;
  }
  const total = Object.values(buckets).reduce((a, b) => a + b, 0);

  // Pending queue (top 50)
  const pendingRes = await sbAny
    .from('exercise_library')
    .select('id, name, slug, muscle_group, movement_pattern, equipment, required_tier, ai_confidence, ai_generated_at, primary_muscles, execution_steps')
    .eq('ai_review_status', 'ai_pending')
    .is('doctor_id', null)
    .order('ai_generated_at', { ascending: false })
    .limit(50);
  type PendingRow = {
    id: string; name: string; slug: string;
    muscle_group: string; movement_pattern: string | null;
    equipment: string | null; required_tier: string;
    ai_confidence: number | null; ai_generated_at: string;
    primary_muscles: string[] | null;
    execution_steps: string[] | null;
  };
  const pending = (pendingRes.data as PendingRow[] | null) ?? [];

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">
      <header className="space-y-1">
        <h1 className="font-syne text-3xl font-bold flex items-center gap-2">
          <Sparkles className="size-6 text-brand-primary" /> Biblioteca de Exercícios — AI
        </h1>
        <p className="text-sm text-text-muted">
          Bulk-gen + review queue. Claude propõe, você aprova ou edita.
        </p>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <KpiCard icon={<TrendingUp className="size-4" />} label="Total" value={String(total)} />
        <KpiCard icon={<CheckCircle2 className="size-4 text-green-400" />} label="Humano" value={String(buckets.human_authored)} />
        <KpiCard icon={<Clock className="size-4 text-amber-400" />} label="AI pendente" value={String(buckets.ai_pending)} accent={buckets.ai_pending > 0} />
        <KpiCard icon={<CheckCircle2 className="size-4 text-brand-primary" />} label="AI aprovado" value={String(buckets.ai_approved + buckets.ai_edited)} />
        <KpiCard icon={<XCircle className="size-4 text-red-400" />} label="AI rejeitado" value={String(buckets.ai_rejected)} />
      </div>

      <section className="rounded-2xl bg-[var(--material-card,rgba(255,255,255,0.03))] border border-[var(--color-border,rgba(255,255,255,0.1))] p-4 space-y-3">
        <header className="flex items-center gap-2">
          <Plus className="size-5 text-brand-primary" />
          <h2 className="font-syne text-lg font-bold">Bulk generate</h2>
        </header>
        <p className="text-xs text-text-muted">
          Cole até 15 nomes de exercício (1 por linha). Claude gera metadata completa em batch.
          Cada um custa ~$0.01-0.02.
        </p>
        <BulkGenerateForm />
      </section>

      <section className="space-y-3">
        <header className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="font-syne text-lg font-bold flex items-center gap-2">
            <Clock className="size-5 text-amber-400" /> Fila de revisão ({pending.length})
          </h2>
          {pending.length > 0 && (
            <span className="text-xs text-text-muted">Top 50 mais recentes</span>
          )}
        </header>
        {pending.length === 0 ? (
          <div className="rounded-2xl bg-[var(--material-card,rgba(255,255,255,0.03))] border border-[var(--color-border,rgba(255,255,255,0.1))] p-8 text-center">
            <p className="text-sm text-text-muted">Fila vazia. Bom trabalho.</p>
            <p className="text-xs text-text-muted/70 mt-1">Gere mais via bulk acima.</p>
          </div>
        ) : (
          <ReviewQueue items={pending} />
        )}
      </section>
    </main>
  );
}

function KpiCard({
  icon, label, value, accent = false,
}: { icon: React.ReactNode; label: string; value: string; accent?: boolean }) {
  return (
    <div className={`rounded-2xl border p-4 ${accent ? 'bg-brand-primary/5 border-brand-primary/30' : 'bg-[var(--material-card,rgba(255,255,255,0.03))] border-[var(--color-border,rgba(255,255,255,0.1))]'}`}>
      <div className="flex items-center gap-2 text-xs text-text-muted uppercase tracking-wider">
        {icon} {label}
      </div>
      <div className="mt-1 font-syne text-2xl font-bold tabular-nums">{value}</div>
    </div>
  );
}
