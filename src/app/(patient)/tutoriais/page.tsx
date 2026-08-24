import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { recommendTutorials } from '@/lib/academy/recommend';
import { TutorialRecommendRow } from '@/components/academy/tutorial-recommend-card';
import { EmptyState } from '@/components/ui/empty-state';
import { PlayCircle } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function PatientTutoriaisPage() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await sb.from('profiles').select('id, role').eq('user_id', user.id).single();
  const profileRow = profile as { id: string; role: 'patient' | 'doctor' | 'admin' } | null;
  if (!profileRow) redirect('/login');

  let assignedDoctorId: string | null = null;
  if (profileRow.role === 'patient') {
    const sbAny = untyped(sb);
    const patRes = await sbAny
      .from('patients')
      .select('assigned_doctor_id')
      .eq('profile_id', profileRow.id)
      .maybeSingle();
    assignedDoctorId = (patRes.data as { assigned_doctor_id?: string | null } | null)?.assigned_doctor_id ?? null;
  }

  const all = await recommendTutorials({
    supabase: sb,
    profileId: profileRow.id,
    role: profileRow.role,
    audience: 'patient',
    assignedDoctorId,
    limit: 50,
  });

  // Particiona em rows
  const continueWatching = all.filter((t) => t.reason === 'continue');
  const fromSpecialist = all.filter((t) => t.reason === 'from_specialist').slice(0, 8);
  const essentials = all.filter((t) => t.reason === 'essential').slice(0, 8);
  const quickTips = all.filter((t) => t.kind === 'quick_tip' && t.reason !== 'continue').slice(0, 8);
  const discover = all.filter((t) => t.reason === 'discover' && t.kind === 'long_form').slice(0, 12);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';

  return (
    <main className="mx-auto max-w-7xl space-y-8 p-4 md:p-6">
      <header className="space-y-1">
        <h1 className="font-syne text-3xl font-bold">Tutoriais Apex</h1>
        <p className="text-sm text-text-muted">
          Ciência aplicada. Aprenda no seu ritmo, ganhe tokens IA por completar.
        </p>
      </header>

      {all.length === 0 ? (
        <EmptyState
          icon={PlayCircle}
          eyebrow="Trilha em curadoria"
          title="Seu próximo tutorial ainda não foi liberado"
          description="Peça uma indicação ao especialista ou explore conteúdos da comunidade enquanto a trilha personalizada nasce."
          action={{ label: "Explorar catálogo", href: "/catalogo/videos" }}
          secondaryAction={{ label: "Falar com especialista", href: "/especialistas" }}
        />
      ) : (
        <>
          {continueWatching.length > 0 && (
            <TutorialRecommendRow
              title="Continue assistindo"
              tutorials={continueWatching}
              supabaseUrl={supabaseUrl}
            />
          )}

          {fromSpecialist.length > 0 && (
            <TutorialRecommendRow
              title="Do seu especialista"
              tutorials={fromSpecialist}
              supabaseUrl={supabaseUrl}
            />
          )}

          {essentials.length > 0 && (
            <TutorialRecommendRow
              title="Essenciais"
              tutorials={essentials}
              supabaseUrl={supabaseUrl}
            />
          )}

          {quickTips.length > 0 && (
            <TutorialRecommendRow
              title="Quick tips (até 2min)"
              tutorials={quickTips}
              supabaseUrl={supabaseUrl}
            />
          )}

          {discover.length > 0 && (
            <TutorialRecommendRow
              title="Pra você descobrir"
              tutorials={discover}
              supabaseUrl={supabaseUrl}
            />
          )}
        </>
      )}
    </main>
  );
}
