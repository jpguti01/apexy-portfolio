'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { WorkoutEditor, type WorkoutPayload } from '@/components/catalog/WorkoutEditor';
import { AiDraftTrigger } from '@/components/marketplace/ai-draft-trigger';
import { catalogFetch } from '@/lib/catalog/client';
import { useTranslations } from 'next-intl';

interface Props {
  mode: 'community' | 'professional';
  initial?: Partial<WorkoutPayload>;
}

export function WorkoutEditorPage({ mode, initial }: Props) {
  const t = useTranslations('doctor.marketplace.new_content.workout');
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const [draftSeed, setDraftSeed] = useState<string>('');

  const submit = async (p: WorkoutPayload) => {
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
      router.push('/marketplace/conteudo?tab=treinos');
      return;
    }
    const j = (await res.json().catch(() => ({}))) as { error?: string };
    setErr(j.error ?? t('publish_error'));
  };

  // The AI draft is seeded by remounting the editor with the generated description.
  const editorInitial: Partial<WorkoutPayload> | undefined = draftSeed
    ? { ...initial, description: [initial?.description, draftSeed].filter(Boolean).join('\n\n') }
    : initial;

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-4">
      <h1 className="text-xl font-semibold">{t('title')}</h1>
      {err && <p className="text-sm text-red-400">{err}</p>}
      <WorkoutEditor
        key={draftSeed || JSON.stringify(initial ?? {}) || 'fresh'}
        mode={mode}
        initial={editorInitial}
        onSubmit={submit}
        aiDraftSlot={
          <AiDraftTrigger
            kind="workout"
            onApply={(text) => setDraftSeed(text)}
          />
        }
      />
    </div>
  );
}
