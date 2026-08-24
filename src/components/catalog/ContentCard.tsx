import Link from 'next/link';
import Image from 'next/image';
import { Bookmark, Clock, Dumbbell, Flame } from 'lucide-react';
import type { ContentCardData } from '@/lib/catalog/types';
import { ProfessionalBadge } from '@/components/catalog/professional-badge';
import { cn } from '@/lib/utils';

const DIFFICULTY_LABEL: Record<string, string> = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
};

interface ContentCardProps {
  data: ContentCardData;
  priority?: boolean;
  professionalAuthor?: { name: string; public_slug: string | null } | null;
}

export function ContentCard({
  data,
  priority = false,
  professionalAuthor,
}: ContentCardProps) {
  const href = `/catalogo/c/${data.slug}`;
  const isRecipe = data.kind === 'recipe';

  return (
    <Link
      href={href}
      className="group block bg-app-bg2 border border-border-subtle rounded-card overflow-hidden transition-all hover:border-border-strong hover:-translate-y-0.5"
    >
      <div
        className={cn(
          'relative w-full bg-app-bg3',
          isRecipe ? 'aspect-[3/4]' : 'aspect-video'
        )}
      >
        {data.cover_url ? (
          <Image
            src={data.cover_url}
            alt={data.title}
            fill
            priority={priority}
            sizes="(max-width: 768px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-text-muted">
            {isRecipe ? <Flame size={32} /> : <Dumbbell size={32} />}
          </div>
        )}
        {professionalAuthor && (
          <div className="absolute top-2 right-2">
            <ProfessionalBadge size="sm" />
          </div>
        )}
        {data.counts.saves >= 3 && (
          <span
            className={cn(
              'absolute bg-app-bg/70 backdrop-blur text-text-primary text-[10px] px-2 py-1 rounded-full flex items-center gap-1',
              professionalAuthor ? 'top-2 left-2' : 'top-2 right-2',
            )}
          >
            <Bookmark size={12} /> {data.counts.saves}
          </span>
        )}
      </div>

      <div className="p-3">
        <h3 className="font-syne text-[14px] font-semibold text-text-primary line-clamp-2 leading-snug">
          {data.title}
        </h3>

        {isRecipe && data.recipe && (
          <p className="mt-1 text-[11px] text-text-muted tabular-nums">
            {data.recipe.kcal != null && <span>{data.recipe.kcal} kcal · </span>}
            {data.recipe.protein_g != null && (
              <span>{Math.round(data.recipe.protein_g)}g P</span>
            )}
            {data.recipe.prep_min != null && <span> · {data.recipe.prep_min} min</span>}
          </p>
        )}

        {!isRecipe && data.workout && (
          <p className="mt-1 text-[11px] text-text-muted flex items-center gap-2">
            <span className="inline-flex items-center gap-1">
              <Clock size={11} />
              {data.workout.duration_min} min
            </span>
            {data.workout.difficulty && (
              <span>
                · {DIFFICULTY_LABEL[data.workout.difficulty] ?? data.workout.difficulty}
              </span>
            )}
          </p>
        )}

        <div className="mt-2 flex items-center justify-between">
          <span className="text-[11px] text-text-muted">@{data.creator.handle}</span>
          {data.counts.adds > 0 && (
            <span className="text-[10px] text-brand-accent font-medium">
              {data.counts.adds} usou
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
