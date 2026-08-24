import Image from 'next/image';
import { User } from 'lucide-react';
import { FollowButton } from './FollowButton';
import type { CreatorProfileWithStats } from '@/lib/catalog/social/queries';

/**
 * Catálogo Fase 2 — header da página pública `/@handle`.
 *
 * Renderizado server-side. O FollowButton (cliente) só aparece quando viewer
 * está autenticado e não é o dono do perfil. Anon vê tudo exceto o botão
 * (acessar /@handle não exige login).
 *
 * Counters vêm denormalizados em creator_profiles (triggers em
 * 20260426_002_creator_follows.sql) — sem JOIN extra.
 */

interface Props {
  creator: CreatorProfileWithStats;
  viewerProfileId: string | null;
  initialFollowing: boolean;
  isOwnProfile: boolean;
}

function formatCount(n: number): string {
  if (n < 1000) return n.toString();
  if (n < 10_000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  if (n < 1_000_000) return `${Math.floor(n / 1000)}k`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
}

export function CreatorHeader({
  creator,
  viewerProfileId,
  initialFollowing,
  isOwnProfile,
}: Props) {
  const showFollow = viewerProfileId !== null && !isOwnProfile;

  return (
    <header className="px-4 pt-6 pb-4 border-b border-border-subtle">
      <div className="flex items-start gap-4">
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full bg-app-bg2 border border-border-subtle">
          {creator.avatar_url ? (
            <Image
              src={creator.avatar_url}
              alt={`Avatar de @${creator.handle}`}
              fill
              sizes="64px"
              className="object-cover"
              priority
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-text-muted">
              <User size={28} aria-hidden />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <h1 className="font-syne text-[18px] font-bold text-text-primary truncate">
            @{creator.handle}
          </h1>
          {creator.name && creator.name !== creator.handle && (
            <p className="text-[13px] text-text-muted truncate">{creator.name}</p>
          )}
          <p className="mt-1 text-[11px] uppercase tracking-[0.08em] text-text-muted/60">
            {creator.rank}
          </p>
        </div>

        {showFollow && (
          <FollowButton
            targetProfileId={creator.profile_id}
            initialFollowing={initialFollowing}
            size="sm"
            variant="primary"
          />
        )}
      </div>

      <dl className="mt-4 flex gap-6 text-[13px]">
        <div className="flex items-baseline gap-1.5">
          <dt className="text-text-muted">Seguidores</dt>
          <dd className="font-semibold text-text-primary tabular-nums">
            {formatCount(creator.followers_count)}
          </dd>
        </div>
        <div className="flex items-baseline gap-1.5">
          <dt className="text-text-muted">Seguindo</dt>
          <dd className="font-semibold text-text-primary tabular-nums">
            {formatCount(creator.following_count)}
          </dd>
        </div>
        <div className="flex items-baseline gap-1.5">
          <dt className="text-text-muted">Publicações</dt>
          <dd className="font-semibold text-text-primary tabular-nums">
            {creator.recent_publications.length}
          </dd>
        </div>
      </dl>

      {creator.bio && (
        <p className="mt-4 text-[14px] leading-relaxed text-text-primary whitespace-pre-line">
          {creator.bio}
        </p>
      )}
    </header>
  );
}
