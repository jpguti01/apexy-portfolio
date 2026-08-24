import Link from 'next/link';
import { cookies } from 'next/headers';
import {
  ArrowRight,
  Bookmark,
  Dumbbell,
  Flame,
  Salad,
  Search,
  Sparkles,
  Trophy,
  Users,
  Video,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { listPublishedByKind } from '@/lib/catalog/queries';
import {
  listProfessionalCatalog,
  type NormalizedProfessionalPost,
} from '@/lib/catalog/professional-feed';
import { listMarketplaceVideoFeed } from '@/lib/marketplace/video-feed';
import { ContentCard } from '@/components/catalog/ContentCard';
import { FeedTabs, type FeedTab } from '@/components/catalog/feed-tabs';
import { CatalogVideoStage } from '@/components/catalog/catalog-video-stage';
import { FounderPioneerBanner } from '@/components/catalog/founder-pioneer-banner';
import { EmptyCreationInvite } from '@/components/catalog/seed-content-showcase';
import type { ContentCardData } from '@/lib/catalog/types';
import { getFounderPioneerStatus } from '@/lib/catalog/pioneer';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<{ aba?: string }>;
}

const TAB_VALUES = ['para-voce', 'profissionais', 'comunidade'] as const;

function resolveActiveTab(
  query: string | undefined,
  cookieValue: string | undefined,
): FeedTab {
  if (query && TAB_VALUES.includes(query as FeedTab)) return query as FeedTab;
  if (cookieValue && TAB_VALUES.includes(cookieValue as FeedTab)) {
    return cookieValue as FeedTab;
  }
  return 'para-voce';
}

interface CatalogItem {
  data: ContentCardData;
  professionalAuthor: { name: string; public_slug: string | null } | null;
}

function professionalToCard(post: NormalizedProfessionalPost): CatalogItem | null {
  if (post.kind !== 'recipe' && post.kind !== 'workout') return null;
  return {
    data: {
      id: post.id,
      slug: post.slug,
      kind: post.kind,
      title: post.title,
      cover_url: post.cover,
      creator: { handle: post.doctor.name, rank: 'apice' },
      counts: { saves: 0, adds: 0 },
    },
    professionalAuthor: {
      name: post.doctor.name,
      public_slug: post.doctor.public_slug,
    },
  };
}

function communityToCard(data: ContentCardData): CatalogItem {
  return { data, professionalAuthor: null };
}

const quickRoutes = [
  {
    href: '/catalogo/videos',
    label: 'Pulse',
    description: 'Vídeos curtos',
    icon: Video,
  },
  {
    href: '/catalogo/buscar?q=hipertrofia',
    label: 'Hipertrofia',
    description: 'Treino e dieta',
    icon: Dumbbell,
  },
  {
    href: '/catalogo/buscar?q=proteico',
    label: 'Proteico',
    description: 'Receitas e shakes',
    icon: Flame,
  },
  {
    href: '/catalogo/salvos',
    label: 'Salvos',
    description: 'Sua biblioteca',
    icon: Bookmark,
  },
  {
    href: '/catalogo/receitas',
    label: 'Receitas',
    description: 'Nutrição prática',
    icon: Salad,
  },
  {
    href: '/catalogo/treinos',
    label: 'Treinos',
    description: 'Planos e séries',
    icon: Trophy,
  },
];

export default async function CatalogHome({ searchParams }: PageProps) {
  const supabase = await createClient();
  const sp = await searchParams;
  const cookieStore = await cookies();
  const activeTab = resolveActiveTab(
    sp.aba,
    cookieStore.get('catalog_default_tab')?.value,
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profileId: string | null = null;
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();
    profileId = profile?.id ?? null;
  }

  const [videos, expertRaw, recipes, workouts, pioneerStatus] = await Promise.all([
    listMarketplaceVideoFeed(supabase, { limit: 12, viewerProfileId: profileId }),
    listProfessionalCatalog(supabase, { limit: 24 }),
    listPublishedByKind(supabase, { kind: 'recipe', limit: 14 }),
    listPublishedByKind(supabase, { kind: 'workout', limit: 14 }),
    getFounderPioneerStatus(supabase, profileId),
  ]);

  const professionalItems = expertRaw
    .map(professionalToCard)
    .filter((x): x is CatalogItem => x !== null);
  const communityItems = [...recipes.items, ...workouts.items].map(communityToCard);

  const mixedItems =
    activeTab === 'profissionais'
      ? professionalItems
      : activeTab === 'comunidade'
        ? communityItems
        : [
            ...professionalItems.slice(0, 8),
            ...communityItems.slice(0, 10),
          ];

  const leadingRecipes = recipes.items.slice(0, 4).map(communityToCard);
  const leadingWorkouts = workouts.items.slice(0, 4).map(communityToCard);

  return (
    <div className="pb-40">
      <FeedTabs initial={activeTab} />

      <div className="space-y-7 px-4 py-4">
        <FounderPioneerBanner status={pioneerStatus} compact />

        <CatalogVideoStage videos={videos} viewerLoggedIn={Boolean(user)} />

        <section className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-6">
          {quickRoutes.map((route) => {
            const Icon = route.icon;
            return (
              <Link
                key={route.href}
                href={route.href}
                className="group flex min-h-[86px] min-w-[188px] items-center gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--material-card)] px-4 py-3 transition-colors hover:border-brand-primary/60 sm:min-w-0"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-primary-soft-15 text-brand-primary">
                  <Icon size={19} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold text-text-primary">{route.label}</span>
                  <span className="mt-0.5 block truncate text-xs text-text-muted">{route.description}</span>
                </span>
              </Link>
            );
          })}
        </section>

        <section className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-3">
            <header className="flex items-end justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-[0.16em] text-brand-primary">
                  <Sparkles size={13} /> Descoberta
                </p>
                <h2 className="font-syne text-2xl font-black text-text-primary">Conteúdo para hoje</h2>
              </div>
              <Link href="/catalogo/buscar" className="hidden items-center gap-2 text-sm font-bold text-brand-primary sm:inline-flex">
                <Search size={15} /> Buscar tudo
              </Link>
            </header>

            {mixedItems.length === 0 ? (
              <EmptyCreationInvite
                title="A comunidade Apexy quer ver seu progresso."
                body="Publique seu primeiro treino, rotina ou receita e ajude a definir o padrão do catálogo desde o início."
                href="/criar"
                cta="Criar conteúdo"
              />
            ) : (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
                {mixedItems.slice(0, 12).map((item, i) => (
                  <ContentCard
                    key={`${item.data.kind}-${item.data.id}`}
                    data={item.data}
                    professionalAuthor={item.professionalAuthor}
                    priority={i < 2}
                  />
                ))}
              </div>
            )}
          </div>

          <aside className="space-y-3">
            <Link
              href="/catalogo/seguindo"
              className="flex items-center justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--material-card)] p-4 hover:border-brand-primary/60"
            >
              <span>
                <span className="flex items-center gap-2 text-sm font-bold text-text-primary">
                  <Users size={16} className="text-brand-primary" /> Seguindo
                </span>
                <span className="mt-1 block text-xs text-text-muted">Creators, especialistas e comunidade</span>
              </span>
              <span className="text-lg text-brand-primary">→</span>
            </Link>

            <MiniStack
              title="Receitas rápidas"
              href="/catalogo/receitas"
              items={leadingRecipes}
              emptyTitle="Qual é o seu prato secreto?"
              emptyBody="Seja o primeiro a compartilhar uma receita que bate macros sem complicar."
              emptyCtaHref="/criar/publicar/recipe"
              emptyCta="Publicar receita"
            />
            <MiniStack
              title="Treinos em destaque"
              href="/catalogo/treinos"
              items={leadingWorkouts}
              emptyTitle="Mostre sua rotina de hoje."
              emptyBody="Publique um treino com objetivo, séries e execução para outros atletas salvarem."
              emptyCtaHref="/criar/publicar/workout"
              emptyCta="Publicar treino"
            />
          </aside>
        </section>

        <section className="space-y-3">
          <header className="flex items-end justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-text-muted">Especialistas</p>
              <h2 className="font-syne text-2xl font-black text-text-primary">Da vitrine para o treino</h2>
            </div>
            <Link href="/catalogo?aba=profissionais" className="text-sm font-bold text-brand-primary">
              Ver profissionais
            </Link>
          </header>

          {professionalItems.length === 0 ? (
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--material-card)] p-5">
              <p className="text-sm font-bold text-text-primary">Escolha especialistas para personalizar sua vitrine.</p>
              <p className="mt-1 max-w-xl text-sm text-text-muted">
                Quando você seguir nutricionistas, personals e criadores, os treinos e conteúdos deles aparecem aqui primeiro.
              </p>
              <Link href="/especialistas" className="mt-4 inline-flex text-sm font-bold text-brand-primary">
                Explorar especialistas →
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {professionalItems.slice(0, 4).map((item, i) => (
                <ContentCard
                  key={`pro-${item.data.id}`}
                  data={item.data}
                  professionalAuthor={item.professionalAuthor}
                  priority={i < 2}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function MiniStack({
  title,
  href,
  items,
  emptyTitle,
  emptyBody,
  emptyCtaHref,
  emptyCta,
}: {
  title: string;
  href: string;
  items: CatalogItem[];
  emptyTitle: string;
  emptyBody: string;
  emptyCtaHref: string;
  emptyCta: string;
}) {
  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--material-card)] p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-text-primary">{title}</h3>
        <Link href={href} className="text-xs font-bold text-brand-primary">
          Abrir
        </Link>
      </div>
      <div className="space-y-2">
        {items.length === 0 ? (
          <div className="relative isolate overflow-hidden rounded-xl border border-brand-primary/20 bg-brand-primary/5 p-3">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 -z-10 opacity-80"
              style={{
                background:
                  'radial-gradient(circle at 14% 0%, rgb(var(--color-primary-rgb) / 0.16), transparent 42%)',
              }}
            />
            <div className="mb-2 inline-flex h-8 w-8 items-center justify-center rounded-[14px] border border-brand-primary/25 bg-brand-primary/10 text-brand-primary">
              {title.toLowerCase().includes('receita') ? <Salad size={15} /> : <Dumbbell size={15} />}
            </div>
            <p className="text-sm font-bold text-text-primary">{emptyTitle}</p>
            <p className="mt-1 text-xs leading-relaxed text-text-muted">{emptyBody}</p>
            <Link
              href={emptyCtaHref}
              className="group mt-3 inline-flex items-center gap-2 rounded-full bg-brand-primary px-3 py-1.5 text-xs font-black text-bg-app shadow-[0_10px_24px_rgb(var(--color-primary-rgb)/0.2)]"
            >
              {emptyCta}
              <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        ) : (
          items.map((item) => (
            <Link
              key={`${title}-${item.data.id}`}
              href={`/catalogo/c/${item.data.slug}`}
              className="grid grid-cols-[54px_1fr] gap-3 rounded-xl p-1.5 transition-colors hover:bg-[var(--material-active)]"
            >
              <span className="relative overflow-hidden rounded-lg bg-[var(--material-control)]">
                {item.data.cover_url ? (
                  <img src={item.data.cover_url} alt="" className="h-14 w-full object-cover" />
                ) : (
                  <span className="grid h-14 place-items-center text-text-muted">
                    {item.data.kind === 'recipe' ? <Salad size={16} /> : <Dumbbell size={16} />}
                  </span>
                )}
              </span>
              <span className="min-w-0 py-1">
                <span className="line-clamp-2 text-xs font-bold leading-tight text-text-primary">
                  {item.data.title}
                </span>
                <span className="mt-1 block truncate text-[11px] text-text-muted">
                  @{item.data.creator.handle}
                </span>
              </span>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
