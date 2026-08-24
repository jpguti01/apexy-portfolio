import Link from 'next/link';
import { Gift } from 'lucide-react';
import { ApexyIconBadge } from '@/components/brand/apexy-icon-badge';
import type { TodayAddition } from '@/lib/catalog/additions';

export function CatalogAdditionBadge({ item }: { item: TodayAddition }) {
  return (
    <Link
      href={`/catalogo/c/${item.contentId}`}
      className="inline-flex items-center gap-2 bg-brand-primary/10 text-brand-primary border border-brand-primary/30 rounded-full px-3 py-1.5 text-[12px] font-syne font-semibold hover:bg-brand-primary/15 transition-colors max-w-full"
    >
      <ApexyIconBadge icon={Gift} tone="gold" size="xs" active />
      <span className="truncate">{item.title}</span>
      {item.creatorHandle && <span className="opacity-60">· @{item.creatorHandle}</span>}
    </Link>
  );
}

export function CatalogAdditionList({ items }: { items: TodayAddition[] }) {
  if (items.length === 0) return null;
  return (
    <section className="px-4 mt-4">
      <p className="text-[11px] text-text-muted font-syne uppercase tracking-widest mb-2">
        Adicionado hoje
      </p>
      <div className="flex flex-wrap gap-2">
        {items.map((i) => (
          <CatalogAdditionBadge key={i.id} item={i} />
        ))}
      </div>
    </section>
  );
}
