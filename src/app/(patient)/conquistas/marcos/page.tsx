// src/app/(patient)/conquistas/marcos/page.tsx
//
// Server Component — render dos 4 milestones para o paciente logado.
// Sort priority:
//   1. near       (pct >= 80, !unlocked)
//   2. in_progress (0 < pct < 80, !unlocked)
//   3. unlocked   (claim presente)
//   4. not_started (pct === 0, !unlocked)
//
// "Voltar para Conquistas" linka pra /progresso?tab=conquistas (que é o
// destino atual do redirect em /conquistas).

import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import {
  getMilestoneProgressForPatient,
  type MilestoneProgress,
} from '@/lib/tokens/progress';
import { MilestoneCard } from './_components/milestone-card';

export const dynamic = 'force-dynamic';

type Bucket = 'near' | 'in_progress' | 'unlocked' | 'not_started';

function bucketOf(p: MilestoneProgress): Bucket {
  if (p.unlocked) return 'unlocked';
  if (p.pct >= 80) return 'near';
  if (p.pct > 0) return 'in_progress';
  return 'not_started';
}

const BUCKET_ORDER: Record<Bucket, number> = {
  near: 0,
  in_progress: 1,
  unlocked: 2,
  not_started: 3,
};

function sortProgress(list: MilestoneProgress[]): MilestoneProgress[] {
  return [...list].sort((a, b) => {
    const ba = BUCKET_ORDER[bucketOf(a)];
    const bb = BUCKET_ORDER[bucketOf(b)];
    if (ba !== bb) return ba - bb;
    // Dentro do mesmo bucket: maior pct primeiro
    if (a.pct !== b.pct) return b.pct - a.pct;
    // Empate: ordem estável por code
    return a.code.localeCompare(b.code);
  });
}

export default async function MarcosPage() {
  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await sb
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle();
  if (!profile) redirect('/login');

  const { data: patient } = await sb
    .from('patients')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle();
  if (!patient) redirect('/onboarding');

  const progresses = await getMilestoneProgressForPatient(sb, patient.id);
  const sorted = sortProgress(progresses);

  const unlockedCount = sorted.filter((p) => p.unlocked).length;

  return (
    <main className="mx-auto max-w-[680px] px-5 pt-8 pb-40 md:pt-10 md:pb-12 space-y-5">
      <div className="space-y-2">
        <Link
          href="/progresso?tab=conquistas"
          className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text-primary transition-colors"
        >
          <ChevronLeft size={14} aria-hidden="true" />
          Voltar para Conquistas
        </Link>
        <h1 className="font-syne text-3xl font-extrabold text-text-primary">
          Marcos
        </h1>
        <p className="text-sm text-text-muted">
          {unlockedCount} de {sorted.length} conquistados — recompensas reais
          que destravam Pro grátis ou cupons no marketplace.
        </p>
      </div>

      <div className="space-y-3">
        {sorted.map((p) => (
          <MilestoneCard key={p.code} progress={p} />
        ))}
      </div>
    </main>
  );
}
