'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { WorkoutEditor, type WorkoutPayload } from '@/components/catalog/WorkoutEditor';
import { Toast } from '@/components/catalog/Toast';
import { catalogFetch } from '@/lib/catalog/client';
import { useAchievements } from '@/components/patient/achievement-provider';

export default function PublishWorkoutPage() {
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const { notifyToken } = useAchievements();

  const submit = async (p: WorkoutPayload) => {
    // Mapeia campos do editor para o shape esperado pelo schema do server.
    const payload = {
      title: p.title,
      description: p.description,
      cover_url: p.cover_media_url ?? undefined,
      duration_min: p.duration_min,
      muscle_groups: p.muscle_groups,
      difficulty: p.difficulty,
      exercises: p.exercises.map((e) => ({
        name: e.name,
        sets: e.sets,
        reps: e.reps,
        rest_s: e.rest_sec,
      })),
      tag_slugs: p.tags,
    };
    const res = await catalogFetch('/api/catalog/publish', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'workout', payload }),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        slug: string;
        tokenEarn?: { delta: number; reason_label: string };
      };
      if (json.tokenEarn) {
        notifyToken({
          delta: json.tokenEarn.delta,
          reasonLabel: json.tokenEarn.reason_label,
        });
      }
      router.push(`/catalogo/c/${json.slug}`);
      return;
    }
    const j = (await res.json().catch(() => ({}))) as { error?: string };
    setErr(j.error ?? 'Falha ao publicar. Tente novamente.');
  };

  return (
    <main>
      <header className="px-5 pt-6 pb-3">
        <p className="text-[11px] text-brand-accent font-syne uppercase tracking-widest">
          Novo treino
        </p>
        <h1 className="font-syne font-extrabold text-xl text-text-primary mt-1">
          Publicar treino
        </h1>
      </header>
      <WorkoutEditor onSubmit={submit} />
      <Toast message={err} onDismiss={() => setErr(null)} />
    </main>
  );
}
