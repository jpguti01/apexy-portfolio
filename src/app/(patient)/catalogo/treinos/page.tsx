import { createClient } from '@/lib/supabase/server';
import { listPublishedByKind } from '@/lib/catalog/queries';
import { ContentFeedWorkout } from '@/components/catalog/ContentFeedWorkout';
import { CategoryChips } from '@/components/catalog/CategoryChips';

const CHIPS = [
  { slug: 'peito', label: 'Peito' },
  { slug: 'costas', label: 'Costas' },
  { slug: 'ombro', label: 'Ombro' },
  { slug: 'perna', label: 'Perna' },
  { slug: 'core', label: 'Core' },
  { slug: 'braco', label: 'Braço' },
  { slug: 'abc', label: 'ABC' },
  { slug: 'full-body', label: 'Full Body' },
  { slug: 'cardio', label: 'Cardio' },
];

export const dynamic = 'force-dynamic';

interface Props {
  searchParams: Promise<{ tag?: string }>;
}

export default async function WorkoutsPage({ searchParams }: Props) {
  const { tag } = await searchParams;
  const supabase = await createClient();
  const { items } = await listPublishedByKind(supabase, {
    kind: 'workout',
    tagSlug: tag,
    limit: 40,
  });
  return (
    <>
      <CategoryChips chips={CHIPS} paramKey="tag" />
      <ContentFeedWorkout items={items} />
    </>
  );
}
