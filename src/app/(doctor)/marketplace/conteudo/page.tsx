import Link from 'next/link';
import { FileText, Image as ImageIcon, Plus, Utensils, Dumbbell, Film } from 'lucide-react';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { listOwnPosts } from '@/lib/doctor/blog';
import { listOwnPortfolio } from '@/lib/doctor/portfolio';
import { getPostInsights } from '@/lib/marketplace/insights';
import { PostRow } from '../_components/post-row';
import { ShareButton } from '@/components/marketplace/share-button';
import { getTranslations } from 'next-intl/server';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<{ tab?: string }>;
}

export default async function MarketplaceConteudoPage({ searchParams }: PageProps) {
  const { profile } = await requirePortal('doctor');
  const t = await getTranslations('doctor.marketplace.content_page');
  const params = await searchParams;
  const activeTab = ['portfolio', 'receitas', 'treinos', 'videos'].includes(params.tab ?? '')
    ? (params.tab as 'portfolio' | 'receitas' | 'treinos' | 'videos')
    : 'blog';

  const supabase = await createClient();
  const { data: doctor } = await supabase
    .from('doctors')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle();
  const doctorId = doctor?.id ?? null;

  const [posts, portfolio, recipes, workouts, videos] = await Promise.all([
    doctorId ? listOwnPosts(supabase, doctorId) : Promise.resolve([]),
    doctorId ? listOwnPortfolio(supabase, doctorId) : Promise.resolve([]),
    supabase
      .from('content_items')
      .select('id, title, slug, status, view_count, published_at, created_at')
      .eq('creator_id', profile.id)
      .eq('kind', 'recipe')
      .eq('faixa', 'expert')
      .order('created_at', { ascending: false })
      .then((r) => r.data ?? []),
    supabase
      .from('content_items')
      .select('id, title, slug, status, view_count, published_at, created_at')
      .eq('creator_id', profile.id)
      .eq('kind', 'workout')
      .eq('faixa', 'expert')
      .order('created_at', { ascending: false })
      .then((r) => r.data ?? []),
    supabase
      .from('content_items')
      .select('id, title, slug, status, view_count, published_at, created_at, kind')
      .eq('creator_id', profile.id)
      .in('kind', ['lesson', 'short'])
      .eq('faixa', 'expert')
      .order('created_at', { ascending: false })
      .then((r) => r.data ?? []),
  ]);

  // Mini-stats per post (N+1 is acceptable for the current low-volume surface).
  const admin = createAdminClient();
  const [recipeInsights, workoutInsights] = await Promise.all([
    Promise.all(recipes.map((r) => getPostInsights(admin, 'recipe', r.id, '30d'))),
    Promise.all(workouts.map((w) => getPostInsights(admin, 'workout', w.id, '30d'))),
  ]);

  return (
    <div className="space-y-4">
      <nav className="flex gap-2 text-sm" aria-label={t('tabs_aria')}>
        {(
          [
            { tab: 'blog', label: `Blog (${posts.length})` },
            { tab: 'portfolio', label: `${t('tabs.portfolio')} (${portfolio.length})` },
            { tab: 'receitas', label: `${t('tabs.recipes')} (${recipes.length})` },
            { tab: 'treinos', label: `${t('tabs.workouts')} (${workouts.length})` },
            { tab: 'videos', label: `${t('tabs.videos')} (${videos.length})` },
          ] as const
        ).map((t) => {
          const active = activeTab === t.tab;
          return (
            <Link
              key={t.tab}
              href={t.tab === 'blog' ? '/marketplace/conteudo' : `/marketplace/conteudo?tab=${t.tab}`}
              aria-current={active ? 'page' : undefined}
              className={`px-3 py-1.5 rounded-full transition-colors ${
                active
                  ? 'bg-brand-primary-soft-15 text-brand-primary font-medium'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>

      {activeTab === 'blog' && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold inline-flex items-center gap-2">
              <FileText size={14} /> Blog
            </h2>
            <Link
              href="/marketplace/conteudo/blog/novo"
              className="apex-cta-pill apex-cta-pill-primary"
            >
              <Plus size={12} /> {t('actions.new_post')}
            </Link>
          </div>
          {posts.length === 0 ? (
            <p className="text-xs text-text-muted apex-card p-4">{t('empty.blog')}</p>
          ) : (
            <div className="grid gap-2">
              {posts.map((p) => (
                <PostRow
                  key={p.id}
                  href={`/marketplace/conteudo/blog/${p.id}/editar`}
                  icon={FileText}
                  title={p.title}
                  status={p.status}
                  meta={
                    p.status === 'published'
                      ? t('meta.published_views', { count: p.view_count })
                      : p.status === 'draft'
                      ? t('status.draft')
                      : t('status.archived')
                  }
                  shareTrigger={
                    p.status === 'published' ? (
                      <ShareButton contentKind="blog" contentId={p.id} />
                    ) : undefined
                  }
                />
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'portfolio' && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold inline-flex items-center gap-2">
              <ImageIcon size={14} /> {t('sections.portfolio')}
            </h2>
            <Link
              href="/marketplace/conteudo/portfolio/novo"
              className="apex-cta-pill apex-cta-pill-primary"
            >
              <Plus size={12} /> {t('actions.new_case')}
            </Link>
          </div>
          {portfolio.length === 0 ? (
            <p className="text-xs text-text-muted apex-card p-4">
              {t('empty.portfolio')}
            </p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {portfolio.map((c) => (
                <Link
                  key={c.id}
                  href={`/marketplace/conteudo/portfolio/${c.id}/editar`}
                  className="apex-card overflow-hidden hover:border-brand-primary-soft-40 transition-colors"
                >
                  { }
                  <img src={c.after_url} alt={c.title} className="w-full h-32 object-cover" />
                  <div className="p-2">
                    <p className="text-xs font-medium truncate">{c.title}</p>
                    <p className="text-[9px] text-text-muted mt-0.5">{c.status}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'receitas' && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold inline-flex items-center gap-2">
              <Utensils size={14} /> {t('sections.recipes')}
            </h2>
            <Link
              href="/marketplace/conteudo/receitas/novo"
              className="apex-cta-pill apex-cta-pill-primary"
            >
              <Plus size={12} /> {t('actions.new_recipe')}
            </Link>
          </div>
          {recipes.length === 0 ? (
            <p className="text-xs text-text-muted apex-card p-4">{t('empty.recipes')}</p>
          ) : (
            <div className="grid gap-2">
              {recipes.map((r, idx) => {
                const ins = recipeInsights[idx];
                return (
                  <PostRow
                    key={r.id}
                    href={`/marketplace/conteudo/receitas/${r.id}/editar`}
                    icon={Utensils}
                    title={r.title}
                    status={r.status as 'draft' | 'published' | 'archived'}
                    meta={
                      r.status === 'published'
                        ? t('meta.published_views', { count: r.view_count })
                        : r.status === 'draft'
                        ? t('status.draft')
                        : t('status.archived')
                    }
                    views={ins.views_unique}
                    conversionRate={ins.conversion_rate * 100}
                    shareTrigger={
                      r.status === 'published' ? (
                        <ShareButton contentKind="recipe" contentId={r.id} />
                      ) : undefined
                    }
                  />
                );
              })}
            </div>
          )}
        </section>
      )}

      {activeTab === 'treinos' && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold inline-flex items-center gap-2">
              <Dumbbell size={14} /> {t('sections.workouts')}
            </h2>
            <Link
              href="/marketplace/conteudo/treinos/novo"
              className="apex-cta-pill apex-cta-pill-primary"
            >
              <Plus size={12} /> {t('actions.new_workout')}
            </Link>
          </div>
          {workouts.length === 0 ? (
            <p className="text-xs text-text-muted apex-card p-4">{t('empty.workouts')}</p>
          ) : (
            <div className="grid gap-2">
              {workouts.map((w, idx) => {
                const ins = workoutInsights[idx];
                return (
                  <PostRow
                    key={w.id}
                    href={`/marketplace/conteudo/treinos/${w.id}/editar`}
                    icon={Dumbbell}
                    title={w.title}
                    status={w.status as 'draft' | 'published' | 'archived'}
                    meta={
                      w.status === 'published'
                        ? t('meta.published_views', { count: w.view_count })
                        : w.status === 'draft'
                        ? t('status.draft')
                        : t('status.archived')
                    }
                    views={ins.views_unique}
                    conversionRate={ins.conversion_rate * 100}
                    shareTrigger={
                      w.status === 'published' ? (
                        <ShareButton contentKind="workout" contentId={w.id} />
                      ) : undefined
                    }
                  />
                );
              })}
            </div>
          )}
        </section>
      )}

      {activeTab === 'videos' && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold inline-flex items-center gap-2">
              <Film size={14} /> {t('sections.videos')}
            </h2>
            <Link
              href="/marketplace/conteudo/videos/novo"
              className="apex-cta-pill apex-cta-pill-primary"
            >
              <Plus size={12} /> {t('actions.new_video')}
            </Link>
          </div>
          {videos.length === 0 ? (
            <p className="text-xs text-text-muted apex-card p-4">
              {t('empty.videos')}
            </p>
          ) : (
            <div className="grid gap-2">
              {videos.map((v) => (
                <PostRow
                  key={v.id}
                  href={`/marketplace/conteudo/videos/${v.id}/editar`}
                  icon={Film}
                  title={v.title}
                  status={v.status as 'draft' | 'published' | 'archived'}
                  meta={
                    v.status === 'published'
                      ? t('meta.published_views', { count: v.view_count })
                      : v.status === 'draft'
                      ? t('status.draft')
                      : t('status.archived')
                  }
                  shareTrigger={
                    v.status === 'published' ? (
                      <ShareButton contentKind={v.kind as 'lesson' | 'short'} contentId={v.id} />
                    ) : undefined
                  }
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
