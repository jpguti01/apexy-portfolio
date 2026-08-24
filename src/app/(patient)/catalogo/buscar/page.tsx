import { createClient } from '@/lib/supabase/server';
import { searchContent } from '@/lib/catalog/queries';
import { SearchParamsSchema } from '@/lib/catalog/schema';
import { ContentCard } from '@/components/catalog/ContentCard';

export const dynamic = 'force-dynamic';

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function SearchPage({ searchParams }: Props) {
  const sp = await searchParams;
  const parsed = SearchParamsSchema.safeParse({
    q: sp.q as string | undefined,
    kind: sp.kind as 'recipe' | 'workout' | undefined,
    limit: 30,
  });
  if (!parsed.success) return <div className="p-8 text-text-muted">Query inválida.</div>;
  const supabase = await createClient();
  const { items } = await searchContent(supabase, parsed.data);

  return (
    <div className="px-4 py-6 pb-40">
      <p className="text-[13px] text-text-muted mb-4">
        {items.length} resultado{items.length === 1 ? '' : 's'} para{' '}
        <strong className="text-text-primary">&ldquo;{parsed.data.q ?? ''}&rdquo;</strong>
      </p>
      {items.length === 0 ? (
        <div className="py-12 text-center text-text-muted font-syne">
          Nada encontrado. Tente outro termo.
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {items.map((i) => (
            <ContentCard key={i.id} data={i} />
          ))}
        </div>
      )}
    </div>
  );
}
