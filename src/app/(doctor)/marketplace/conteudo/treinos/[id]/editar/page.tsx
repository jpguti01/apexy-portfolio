import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { WorkoutEditClient } from './workout-edit-client';
import { getTranslations } from 'next-intl/server';

export const dynamic = 'force-dynamic';

type Params = Promise<{ id: string }>;

export default async function EditWorkoutPage({ params }: { params: Params }) {
  const { id } = await params;
  const { profile } = await requirePortal('doctor');
  const t = await getTranslations('doctor.marketplace.edit_content');
  const supabase = await createClient();

  const { data: item } = await supabase
    .from('content_items')
    .select('id, creator_id, kind, title, description, cover_url, status')
    .eq('id', id)
    .maybeSingle();

  if (!item || (item as { kind?: string }).kind !== 'workout') notFound();
  const row = item as {
    id: string;
    creator_id: string;
    title: string | null;
    description: string | null;
    cover_url: string | null;
    status: string | null;
  };
  if (row.creator_id !== profile.id) {
    redirect('/marketplace/conteudo?tab=treinos&error=forbidden');
  }

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-5">
      <header className="space-y-1">
        <h1 className="font-syne text-2xl font-bold">{t('workout.title')}</h1>
        <p className="text-sm text-text-muted">
          {t('description')}
        </p>
      </header>

      <WorkoutEditClient
        id={row.id}
        initial={{
          title: row.title ?? '',
          description: row.description ?? '',
          cover_url: row.cover_url ?? '',
          tags: [],
          status: (row.status as 'draft' | 'published' | 'archived' | null) ?? 'published',
        }}
      />
    </div>
  );
}
