import { ContentCard } from './ContentCard';
import { WorkoutSeedShowcase } from './seed-content-showcase';
import type { ContentCardData } from '@/lib/catalog/types';

export function ContentFeedWorkout({ items }: { items: ContentCardData[] }) {
  if (!items.length) {
    return <WorkoutSeedShowcase />;
  }
  return (
    <div className="px-4 pb-24 space-y-3 max-w-2xl mx-auto">
      {items.map((item, i) => (
        <ContentCard key={item.id} data={item} priority={i < 2} />
      ))}
    </div>
  );
}
