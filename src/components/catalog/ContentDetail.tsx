'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Bookmark, Heart, Plus, Share2, ChevronLeft } from 'lucide-react';
import { AddToPlanSheet } from './AddToPlanSheet';
import { cn } from '@/lib/utils';
import { catalogFetch } from '@/lib/catalog/client';
import { FollowButton } from './social/FollowButton';
import { ContentCommentsThread } from './social/ContentCommentsThread';
import type { CommentItemData } from './social/CommentItem';

interface DetailData {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  cover_url: string | null;
  kind: 'recipe' | 'workout';
  creator: { handle: string; rank: string; bio: string | null };
  /** profile_id do criador — necessário pro FollowButton (target). */
  creator_profile_id: string | null;
  recipe?: {
    meal_type: string | null;
    prep_min: number | null;
    servings: number;
    kcal: number | null;
    protein_g: number | null;
    carb_g: number | null;
    fat_g: number | null;
    diet_flags: string[];
  };
  workout?: {
    muscle_groups: string[];
    difficulty: string | null;
    equipment: string | null;
    duration_min: number;
  };
  ingredients?: Array<{ position: number; food_name: string; amount: string }>;
  steps?: Array<{ position: number; text: string }>;
  exercises?: Array<{
    position: number;
    name: string;
    sets: number | null;
    reps: string | null;
    rest_s: number | null;
    notes: string | null;
  }>;
  tags: Array<{ slug: string; label: string }>;
}

interface Props {
  data: DetailData;
  viewerState: { liked: boolean; saved: boolean };
  isAuthenticated: boolean;
  /** profile_id do viewer atual; null pra anônimos ou pré-onboarding. */
  viewerProfileId?: string | null;
  /** Server-side flag gate; false esconde TODA a UI social. */
  socialEnabled?: boolean;
  isContentCreator?: boolean;
  viewerIsFollowingCreator?: boolean;
  initialComments?: CommentItemData[];
  initialNextCursor?: string | null;
  quotaInfo?: { remaining: number; resetAt: string } | null;
}

export function ContentDetail({
  data,
  viewerState,
  isAuthenticated,
  viewerProfileId = null,
  socialEnabled = false,
  isContentCreator = false,
  viewerIsFollowingCreator = false,
  initialComments = [],
  initialNextCursor = null,
  quotaInfo = null,
}: Props) {
  const router = useRouter();
  const [liked, setLiked] = useState(viewerState.liked);
  const [saved, setSaved] = useState(viewerState.saved);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Render do FollowButton: só faz sentido quando (a) flag on, (b) viewer
  // logado, (c) viewer NÃO é o próprio criador, (d) temos profile_id do
  // criador. Anônimos veem o link do @handle normal sem CTA.
  const showFollowButton =
    socialEnabled &&
    isAuthenticated &&
    !isContentCreator &&
    !!data.creator_profile_id;

  // Quota cap: FREE atinge 0 → bloqueia o form via canComment=false.
  const canComment =
    socialEnabled && isAuthenticated && (!quotaInfo || quotaInfo.remaining > 0);

  async function toggle(action: 'like' | 'unlike' | 'save' | 'unsave' | 'share') {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    await catalogFetch('/api/catalog/interact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content_id: data.id, action }),
    });
  }

  async function share() {
    const url = `${window.location.origin}/catalogo/c/${data.slug}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: data.title, url });
      } catch {
        /* user cancelled */
      }
    } else {
      await navigator.clipboard.writeText(url);
    }
    void toggle('share');
  }

  return (
    <article className="pb-28">
      <header className="relative">
        <Link
          href="/catalogo"
          className="absolute top-4 left-4 z-10 p-2 bg-app-bg/80 backdrop-blur rounded-full"
          aria-label="Voltar"
        >
          <ChevronLeft size={18} />
        </Link>
        {data.cover_url ? (
          <div className="relative w-full aspect-[4/3] md:aspect-[16/9]">
            <Image
              src={data.cover_url}
              alt={data.title}
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
          </div>
        ) : (
          <div className="w-full aspect-[4/3] md:aspect-[16/9] bg-app-bg2 flex items-center justify-center text-text-muted">
            Sem imagem
          </div>
        )}
      </header>

      <div className="px-4 pt-5 max-w-3xl mx-auto">
        <h1 className="font-syne font-extrabold text-2xl text-text-primary leading-tight">
          {data.title}
        </h1>
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className="text-[13px] text-text-muted">
            Por{' '}
            <Link href={`/@${data.creator.handle}`} className="text-brand-primary">
              @{data.creator.handle}
            </Link>
            {data.creator.rank !== 'iniciante' && <span> · {data.creator.rank}</span>}
          </p>
          {showFollowButton && data.creator_profile_id && (
            <FollowButton
              targetProfileId={data.creator_profile_id}
              initialFollowing={viewerIsFollowingCreator}
              size="sm"
            />
          )}
        </div>

        {data.kind === 'recipe' && data.recipe && (
          <div className="mt-4 grid grid-cols-4 gap-2 tabular-nums text-center">
            <Metric label="Kcal" value={data.recipe.kcal} />
            <Metric label="Proteína" value={data.recipe.protein_g} suffix="g" />
            <Metric label="Carbo" value={data.recipe.carb_g} suffix="g" />
            <Metric label="Gordura" value={data.recipe.fat_g} suffix="g" />
          </div>
        )}

        {data.kind === 'workout' && data.workout && (
          <div className="mt-4 flex flex-wrap gap-2 text-[12px]">
            <Badge>{data.workout.duration_min} min</Badge>
            {data.workout.difficulty && <Badge>{data.workout.difficulty}</Badge>}
            {data.workout.equipment && <Badge>{data.workout.equipment.replace('_', ' ')}</Badge>}
            {data.workout.muscle_groups.map((m) => (
              <Badge key={m}>{m}</Badge>
            ))}
          </div>
        )}

        {data.description && (
          <p className="mt-4 text-[14px] text-text-primary/90 whitespace-pre-wrap leading-relaxed">
            {data.description}
          </p>
        )}

        {data.kind === 'recipe' && data.ingredients && data.ingredients.length > 0 && (
          <section className="mt-6">
            <h2 className="font-syne font-bold text-[15px] text-text-primary mb-2">
              Ingredientes
            </h2>
            <ul className="space-y-1.5 text-[14px]">
              {data.ingredients.map((ing) => (
                <li
                  key={ing.position}
                  className="flex justify-between border-b border-border-subtle/50 py-1.5"
                >
                  <span className="text-text-primary">{ing.food_name}</span>
                  <span className="text-text-muted tabular-nums">{ing.amount}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {data.kind === 'recipe' && data.steps && data.steps.length > 0 && (
          <section className="mt-6">
            <h2 className="font-syne font-bold text-[15px] text-text-primary mb-2">
              Modo de preparo
            </h2>
            <ol className="space-y-3 text-[14px]">
              {data.steps.map((s, i) => (
                <li key={s.position} className="flex gap-3">
                  <span className="shrink-0 w-6 h-6 rounded-full bg-brand-primary/15 text-brand-primary text-[12px] font-bold flex items-center justify-center">
                    {i + 1}
                  </span>
                  <p className="text-text-primary/90">{s.text}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {data.kind === 'workout' && data.exercises && data.exercises.length > 0 && (
          <section className="mt-6">
            <h2 className="font-syne font-bold text-[15px] text-text-primary mb-2">Exercícios</h2>
            <ul className="space-y-2 text-[14px]">
              {data.exercises.map((ex) => (
                <li
                  key={ex.position}
                  className="p-3 bg-app-bg2 border border-border-subtle rounded-card"
                >
                  <p className="font-syne font-semibold text-text-primary">{ex.name}</p>
                  <p className="text-[12px] text-text-muted mt-1 tabular-nums">
                    {ex.sets && <span>{ex.sets} séries</span>}
                    {ex.reps && <span> · {ex.reps} reps</span>}
                    {ex.rest_s && <span> · descanso {ex.rest_s}s</span>}
                  </p>
                  {ex.notes && <p className="text-[12px] text-text-muted mt-1">{ex.notes}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}

        {data.tags.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-1.5">
            {data.tags.map((t) => (
              <span
                key={t.slug}
                className="px-2.5 py-1 rounded-full text-[11px] bg-app-bg2 border border-border-subtle text-text-muted"
              >
                #{t.label}
              </span>
            ))}
          </div>
        )}
      </div>

      {socialEnabled && (
        <ContentCommentsThread
          contentId={data.id}
          contentSlug={data.slug}
          initialComments={initialComments}
          initialNextCursor={initialNextCursor}
          viewerProfileId={viewerProfileId}
          isContentCreator={isContentCreator}
          canComment={canComment}
          quotaInfo={quotaInfo}
        />
      )}

      <div className="fixed bottom-0 inset-x-0 md:left-64 md:ml-3 md:right-3 md:bottom-4 z-40">
        <div className="max-w-3xl mx-auto p-3 bg-app-bg2/95 backdrop-blur-md border-t md:border border-border-strong md:rounded-2xl flex items-center gap-2 shadow-2xl">
          <IconButton
            active={liked}
            onClick={() => {
              const next = !liked;
              setLiked(next);
              void toggle(next ? 'like' : 'unlike');
            }}
            aria-label="Curtir"
          >
            <Heart size={18} fill={liked ? 'currentColor' : 'none'} />
          </IconButton>
          <IconButton
            active={saved}
            onClick={() => {
              const next = !saved;
              setSaved(next);
              void toggle(next ? 'save' : 'unsave');
            }}
            aria-label="Salvar"
          >
            <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} />
          </IconButton>
          <IconButton onClick={share} aria-label="Compartilhar">
            <Share2 size={18} />
          </IconButton>
          <button
            type="button"
            onClick={() => (isAuthenticated ? setSheetOpen(true) : router.push('/login'))}
            className="flex-1 ml-1 py-3 bg-brand-primary text-on-primary rounded-xl font-syne font-bold text-[14px] flex items-center justify-center gap-2"
          >
            <Plus size={16} /> Adicionar ao meu dia
          </button>
        </div>
      </div>

      <AddToPlanSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        contentId={data.id}
        contentKind={data.kind}
        contentTitle={data.title}
      />
    </article>
  );
}

function Metric({
  label,
  value,
  suffix,
}: {
  label: string;
  value: number | null | undefined;
  suffix?: string;
}) {
  return (
    <div className="p-3 bg-app-bg2 border border-border-subtle rounded-card">
      <p className="text-[11px] text-text-muted">{label}</p>
      <p className="font-syne font-bold text-text-primary text-[16px]">
        {value != null ? `${Math.round(value)}${suffix ?? ''}` : '—'}
      </p>
    </div>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="px-2 py-1 rounded-full bg-app-bg2 border border-border-subtle text-text-muted">
      {children}
    </span>
  );
}

function IconButton({
  children,
  active,
  className,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      className={cn(
        'w-10 h-10 rounded-xl border flex items-center justify-center transition-colors',
        active
          ? 'bg-brand-primary/15 border-brand-primary/40 text-brand-primary'
          : 'bg-app-bg3 border-border-subtle text-text-muted hover:text-text-primary',
        className
      )}
    >
      {children}
    </button>
  );
}
