import { createClient } from '@/lib/supabase/server';
import { listPublishedByKind } from '@/lib/catalog/queries';
import { ContentGridRecipe } from '@/components/catalog/ContentGridRecipe';
import { CategoryChips } from '@/components/catalog/CategoryChips';

const CHIPS = [
  { slug: 'cafe', label: 'Café' },
  { slug: 'almoco', label: 'Almoço' },
  { slug: 'jantar', label: 'Jantar' },
  { slug: 'lanche', label: 'Lanche' },
  { slug: 'pre-treino', label: 'Pré-treino' },
  { slug: 'pos-treino', label: 'Pós-treino' },
  { slug: 'sobremesa', label: 'Sobremesa' },
  { slug: 'shake', label: 'Shake' },
];

export const dynamic = 'force-dynamic';

interface Props {
  searchParams: Promise<{ tag?: string }>;
}

export default async function RecipesPage({ searchParams }: Props) {
  const { tag } = await searchParams;
  const supabase = await createClient();
  const { items } = await listPublishedByKind(supabase, {
    kind: 'recipe',
    tagSlug: tag,
    limit: 40,
  });
  return (
    <>
      <CategoryChips chips={CHIPS} paramKey="tag" />
      <ContentGridRecipe items={items} />
    </>
  );
}
