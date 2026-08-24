import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { isFeatureEnabled } from '@/lib/feature-flags';
import { getCreatorByHandle } from '@/lib/catalog/social/queries';
import { normalizeHandle } from '@/lib/catalog/social/handle-utils';
import { CreatorHeader } from '@/components/catalog/social/CreatorHeader';
import { CreatorPublicationsGrid } from '@/components/catalog/social/CreatorPublicationsGrid';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ handle: string }>;
}

/**
 * Página pública do criador `/@handle` (também aceita `/handle` sem o @).
 *
 * Anônimo pode acessar — proxy abre essa rota como pública.
 * Flag `catalog_social_enabled` precisa estar ON; quando OFF, devolve 404
 * (sem vazar a presença do feature). Como anon não tem profile_id, a flag
 * é avaliada com `null` → cai no rollout global %.
 */

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { handle: raw } = await params;
  const handle = normalizeHandle(raw);
  if (!handle) return { title: 'Página não encontrada · Apex' };

  const sb = await createClient();
  const enabled = await isFeatureEnabled(sb, 'catalog_social_enabled', null);
  if (!enabled) return { title: 'Página não encontrada · Apex' };

  const creator = await getCreatorByHandle(sb, handle);
  if (!creator) return { title: 'Página não encontrada · Apex' };

  const description =
    creator.bio?.trim().slice(0, 160) ?? `Conteúdos de @${creator.handle} no Apex.`;

  return {
    title: `@${creator.handle} · Apex`,
    description,
    openGraph: {
      title: `@${creator.handle} · Apex`,
      description,
      type: 'profile',
    },
    twitter: {
      card: 'summary',
      title: `@${creator.handle} · Apex`,
      description,
    },
  };
}

export default async function HandlePage({ params }: PageProps) {
  const { handle: raw } = await params;
  const handle = normalizeHandle(raw);
  if (!handle) notFound();

  const sb = await createClient();
  const enabled = await isFeatureEnabled(sb, 'catalog_social_enabled', null);
  if (!enabled) notFound();

  const creator = await getCreatorByHandle(sb, handle);
  if (!creator) notFound();

  const { data: { user } } = await sb.auth.getUser();
  let viewerProfileId: string | null = null;
  let initialFollowing = false;
  let isOwnProfile = false;

  if (user) {
    const { data: viewerProfile } = await sb
      .from('profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();
    if (viewerProfile) {
      viewerProfileId = viewerProfile.id;
      isOwnProfile = viewerProfile.id === creator.profile_id;
      if (!isOwnProfile) {
        const { data: follow } = await sb
          .from('creator_follows')
          .select('follower_profile_id')
          .eq('follower_profile_id', viewerProfile.id)
          .eq('followee_profile_id', creator.profile_id)
          .maybeSingle();
        initialFollowing = !!follow;
      }
    }
  }

  return (
    <main aria-label={`Perfil de @${creator.handle}`} className="pb-24">
      <CreatorHeader
        creator={creator}
        viewerProfileId={viewerProfileId}
        initialFollowing={initialFollowing}
        isOwnProfile={isOwnProfile}
      />
      <section className="px-4 pt-6">
        <h2 className="font-syne text-[14px] font-bold text-text-primary mb-3">
          Publicações
        </h2>
        <CreatorPublicationsGrid
          items={creator.recent_publications}
          emptyMessage="Ainda não publicou nada."
          priorityCount={2}
        />
      </section>
    </main>
  );
}
