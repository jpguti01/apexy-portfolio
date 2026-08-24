'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { RecipeEditor, type RecipePayload } from '@/components/catalog/RecipeEditor';
import { AiDraftTrigger } from '@/components/marketplace/ai-draft-trigger';
import { catalogFetch } from '@/lib/catalog/client';
import { useTranslations } from 'next-intl';

interface Props {
  mode: 'community' | 'professional';
  initial?: Partial<RecipePayload>;
}

export function RecipeEditorPage({ mode, initial }: Props) {
  const t = useTranslations('doctor.marketplace.new_content.recipe');
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const [draftSeed, setDraftSeed] = useState<string>('');

  const submit = async (p: RecipePayload) => {
    const payload = {
      title: p.title,
      description: p.description,
      cover_url: p.cover_media_url ?? undefined,
      meal_type: p.meal_type ?? undefined,
      prep_min: p.prep_minutes ?? undefined,
      macros: {
        kcal: p.kcal,
        protein_g: p.protein_g,
        carb_g: p.carbs_g,
        fat_g: p.fat_g,
      },
      ingredients: p.ingredients.map((i) => {
        const text = i.text.trim();
        const lastComma = text.lastIndexOf(',');
        if (lastComma === -1) return { food_name: text || 'item', amount: '1 un' };
        const name = text.slice(0, lastComma).trim();
        const amt = text.slice(lastComma + 1).trim();
        return { food_name: name || 'item', amount: amt || '1 un' };
      }),
      steps: p.steps.map((s) => ({ text: s })),
      tag_slugs: p.tags,
    };

    const res = await catalogFetch('/api/catalog/publish', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'recipe', payload }),
    });

    if (res.ok) {
      router.push('/marketplace/conteudo?tab=receitas');
      return;
    }
    const j = (await res.json().catch(() => ({}))) as { error?: string };
    setErr(j.error ?? t('publish_error'));
  };

  // The AI draft is seeded by remounting the editor with the generated description.
  const editorInitial: Partial<RecipePayload> | undefined = draftSeed
    ? { ...initial, description: [initial?.description, draftSeed].filter(Boolean).join('\n\n') }
    : initial;

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-4">
      <h1 className="text-xl font-semibold">{t('title')}</h1>
      {err && <p className="text-sm text-red-400">{err}</p>}
      <RecipeEditor
        key={draftSeed || JSON.stringify(initial ?? {}) || 'fresh'}
        mode={mode}
        initial={editorInitial}
        onSubmit={submit}
        aiDraftSlot={
          <AiDraftTrigger
            kind="recipe"
            onApply={(text) => setDraftSeed(text)}
          />
        }
      />
    </div>
  );
}
