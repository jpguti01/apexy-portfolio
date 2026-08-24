import Link from 'next/link';
import Image from 'next/image';
import { Dumbbell, Flame } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ContentItemSummary } from '@/lib/catalog/social/queries';

/**
 * Catálogo Fase 2 — grid de publicações usado por:
 *  - `/@handle` (perfil público de criador)
 *  - `/catalogo/seguindo` (feed de quem o viewer segue)
 *
 * Contraste com `<ContentCard />` (Fase 1): aqui operamos sobre
 * `ContentItemSummary`, que NÃO carrega creator/counts/macros — as queries
 * social retornam só os campos mínimos para link + cover. Isso mantém o feed
 * leve (uma linha por publicação no SQL) e evita N+1 caso queiramos paginar.
 *
 * O empty state é opcional via `emptyMessage`; quando omitido o componente
 * simplesmente não renderiza nada (caller decide o que mostrar).
 */
interface Props {
  items: ContentItemSummary[];
  emptyMessage?: string;
  /** `priority` para as N primeiras imagens — útil em LCP no `/@handle`. */
  priorityCount?: number;
}

export function CreatorPublicationsGrid({
  items,
  emptyMessage,
  priorityCount = 0,
}: Props) {
  if (items.length === 0) {
    if (!emptyMessage) return null;
    return (
      <div className="px-4 py-12 text-center text-text-muted font-syne">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
      {items.map((item, i) => (
        <PublicationCard
          key={item.id}
          item={item}
          priority={i < priorityCount}
        />
      ))}
    </div>
  );
}

function PublicationCard({
  item,
  priority,
}: {
  item: ContentItemSummary;
  priority: boolean;
}) {
  const isRecipe = item.kind === 'recipe';
  return (
    <Link
      href={`/catalogo/c/${item.slug}`}
      className="group block bg-app-bg2 border border-border-subtle rounded-card overflow-hidden transition-all hover:border-border-strong hover:-translate-y-0.5"
    >
      <div
        className={cn(
          'relative w-full bg-app-bg3',
          isRecipe ? 'aspect-[3/4]' : 'aspect-video'
        )}
      >
        {item.cover_url ? (
          <Image
            src={item.cover_url}
            alt={item.title}
            fill
            priority={priority}
            sizes="(max-width: 768px) 50vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-text-muted">
            {isRecipe ? <Flame size={28} aria-hidden /> : <Dumbbell size={28} aria-hidden />}
          </div>
        )}
      </div>
      <div className="p-3">
        <h3 className="font-syne text-[13px] font-semibold text-text-primary line-clamp-2 leading-snug">
          {item.title}
        </h3>
      </div>
    </Link>
  );
}
