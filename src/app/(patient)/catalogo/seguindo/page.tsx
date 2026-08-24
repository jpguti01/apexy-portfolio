import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { isFeatureEnabled } from '@/lib/feature-flags';
import { listFollowingFeed } from '@/lib/catalog/social/queries';
import { FollowingEmptyState } from '@/components/catalog/social/FollowingEmptyState';
import { CreatorPublicationsGrid } from '@/components/catalog/social/CreatorPublicationsGrid';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<{ cursor?: string }>;
}

/**
 * `/catalogo/seguindo` — feed de publicações dos criadores que o viewer segue.
 *
 * Fluxo:
 * 1. Auth obrigatório (redirect /login se anon, com `next` pra retomar).
 * 2. Flag `catalog_social_enabled` precisa estar ON pro perfil — caso contrário
 *    notFound() pra não vazar a presença do feature.
 * 3. Empty state mostrado só na primeira página (sem cursor) e zero items.
 * 4. Pagination via cursor por `published_at` (DESC). Botão "Carregar mais
 *    antigos" linka pra mesma rota com `?cursor=<iso>`.
 */
export default async function SeguindoPage({ searchParams }: PageProps) {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/login?next=/catalogo/seguindo');

  const { data: profile } = await sb
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle();
  if (!profile) redirect('/login?next=/catalogo/seguindo');

  const enabled = await isFeatureEnabled(sb, 'catalog_social_enabled', profile.id);
  if (!enabled) notFound();

  const params = await searchParams;
  const { items, next_cursor } = await listFollowingFeed(sb, {
    follower_profile_id: profile.id,
    limit: 30,
    before_published_at: params.cursor,
  });

  if (items.length === 0 && !params.cursor) {
    return (
      <div className="px-4 py-6 pb-40">
        <FollowingEmptyState />
      </div>
    );
  }

  return (
    <div className="px-4 py-6 pb-40 space-y-6">
      <CreatorPublicationsGrid items={items} priorityCount={4} />
      {next_cursor && (
        <div className="flex justify-center pt-4">
          <Link
            href={`/catalogo/seguindo?cursor=${encodeURIComponent(next_cursor)}`}
            className="inline-flex h-10 items-center justify-center rounded-full border border-border-subtle px-5 text-[13px] font-medium text-text-primary hover:bg-app-bg2 transition-colors"
          >
            Carregar mais antigos
          </Link>
        </div>
      )}
    </div>
  );
}
