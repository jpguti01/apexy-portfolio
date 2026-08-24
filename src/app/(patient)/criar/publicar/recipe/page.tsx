'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RecipeEditor, type RecipePayload } from '@/components/catalog/RecipeEditor';
import { Toast } from '@/components/catalog/Toast';
import { catalogFetch } from '@/lib/catalog/client';
import { useAchievements } from '@/components/patient/achievement-provider';

export default function PublishRecipePage() {
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const { notifyToken } = useAchievements();

  const submit = async (p: RecipePayload) => {
    // Mapeia campos do editor para o shape esperado pelo schema do server.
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
          Nova receita
        </p>
        <h1 className="font-syne font-extrabold text-xl text-text-primary mt-1">
          Publicar receita
        </h1>
      </header>
      <RecipeEditor onSubmit={submit} />
      <Toast message={err} onDismiss={() => setErr(null)} />
    </main>
  );
}
