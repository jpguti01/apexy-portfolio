import { ContentCard } from './ContentCard';
import { RecipeSeedShowcase } from './seed-content-showcase';
import type { ContentCardData } from '@/lib/catalog/types';

export function ContentGridRecipe({ items }: { items: ContentCardData[] }) {
  if (!items.length) {
    return <RecipeSeedShowcase />;
  }
  return (
    <div className="px-4 pb-24">
      <div className="columns-2 md:columns-3 lg:columns-4 gap-3 space-y-3 [&>*]:break-inside-avoid">
        {items.map((item, i) => (
          <ContentCard key={item.id} data={item} priority={i < 4} />
        ))}
      </div>
    </div>
  );
}
