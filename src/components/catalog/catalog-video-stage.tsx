'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import {
  Bookmark,
  Heart,
  MessageCircle,
  Play,
  Share2,
  Sparkles,
} from 'lucide-react';
import type { MarketplaceVideoFeedItem } from '@/lib/marketplace/video-feed';
import { PulseSeedShowcase } from './seed-content-showcase';

interface Props {
  videos: MarketplaceVideoFeedItem[];
  viewerLoggedIn: boolean;
}

function formatCount(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1)}K`;
  return String(value);
}

function profileHref(video: MarketplaceVideoFeedItem): string {
  if (video.creator.publicSlug) return `/nutricionistas/${video.creator.publicSlug}`;
  return video.creator.profileId ? `/especialistas/${video.creator.profileId}` : '/especialistas';
}

function contentHref(video: MarketplaceVideoFeedItem): string {
  return `/catalogo/c/${video.slug}`;
}

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'AP';
}

export function CatalogVideoStage({ videos, viewerLoggedIn }: Props) {
  const [selectedId, setSelectedId] = useState(videos[0]?.id ?? null);
  const [liked, setLiked] = useState<Record<string, boolean>>(
    Object.fromEntries(videos.map((video) => [video.id, video.viewer.liked])),
  );
  const [saved, setSaved] = useState<Record<string, boolean>>(
    Object.fromEntries(videos.map((video) => [video.id, video.viewer.saved])),
  );
  const [message, setMessage] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const selected = videos.find((video) => video.id === selectedId) ?? videos[0] ?? null;

  if (!selected) {
    return <PulseSeedShowcase />;
  }

  const toggle = (kind: 'like' | 'save') => {
    if (!viewerLoggedIn) {
      setMessage('Entre para interagir');
      return;
    }

    const current = kind === 'like' ? liked[selected.id] : saved[selected.id];
    const action = kind === 'like'
      ? current ? 'unlike' : 'like'
      : current ? 'unsave' : 'save';

    if (kind === 'like') {
      setLiked((prev) => ({ ...prev, [selected.id]: !current }));
    } else {
      setSaved((prev) => ({ ...prev, [selected.id]: !current }));
    }

    startTransition(async () => {
      const res = await fetch('/api/catalog/interact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ content_id: selected.id, action }),
      });
      if (!res.ok) setMessage('Ação não salva');
    });
  };

  const share = () => {
    const url = `${window.location.origin}${contentHref(selected)}`;
    startTransition(async () => {
      await fetch('/api/catalog/interact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ content_id: selected.id, action: 'share' }),
      }).catch(() => undefined);
    });

    if (navigator.share) {
      navigator.share({ title: selected.title, url }).catch(() => undefined);
    } else {
      navigator.clipboard.writeText(url).then(() => setMessage('Link copiado'));
    }
  };

  return (
    <section className="overflow-hidden rounded-[28px] border border-white/10 bg-black text-white shadow-2xl">
      <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="relative min-h-[620px] lg:min-h-[680px]">
          {selected.videoUrl ? (
            <video
              key={selected.id}
              src={selected.videoUrl}
              poster={selected.thumbnailUrl ?? undefined}
              muted
              loop
              playsInline
              controls
              preload="metadata"
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : selected.thumbnailUrl ? (
            <img src={selected.thumbnailUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <div className="absolute inset-0 grid place-items-center bg-zinc-950">
              <Play size={52} className="text-white/35" />
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-black/35" />

          <div className="absolute left-4 right-4 top-4 z-10 flex items-center justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-[0.18em] text-brand-primary">
                <Sparkles size={13} /> Apexy Pulse
              </p>
              <h2 className="mt-1 font-syne text-2xl font-bold">Para você agora</h2>
            </div>
            <Link
              href="/catalogo/videos"
              className="rounded-full bg-white px-4 py-2 text-xs font-bold text-black"
            >
              Ver feed
            </Link>
          </div>

          <div className="absolute bottom-0 left-0 right-0 z-10 p-4 md:p-6">
            <Link href={profileHref(selected)} className="mb-4 inline-flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-white/10 text-xs font-bold ring-1 ring-white/20">
                {selected.creator.avatarUrl ? (
                  <img src={selected.creator.avatarUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  initials(selected.creator.name)
                )}
              </span>
              <span>
                <span className="block text-sm font-bold">{selected.creator.name}</span>
                <span className="block text-xs text-white/[0.55]">
                  {selected.creator.specialty ?? 'Especialista'}
                </span>
              </span>
            </Link>

            <Link href={contentHref(selected)} className="block max-w-2xl">
              <h3 className="font-syne text-3xl font-black leading-tight md:text-5xl">
                {selected.title}
              </h3>
            </Link>
            {selected.description && (
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/70 md:text-base">
                {selected.description}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {selected.tags.slice(0, 5).map((tag) => (
                <Link
                  key={tag.slug}
                  href={`/catalogo/buscar?q=${encodeURIComponent(tag.slug)}`}
                  className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-brand-primary"
                >
                  #{tag.slug}
                </Link>
              ))}
            </div>
          </div>

          <div className="absolute bottom-6 right-4 z-20 flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={() => toggle('like')}
              className={`flex h-12 w-12 items-center justify-center rounded-full ${
                liked[selected.id] ? 'bg-brand-primary text-bg-app' : 'bg-white/[0.12] text-white'
              }`}
              aria-label="Curtir"
            >
              <Heart size={23} fill={liked[selected.id] ? 'currentColor' : 'none'} />
            </button>
            <Link
              href={`${contentHref(selected)}#comentarios`}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-white/[0.12] text-white"
              aria-label="Comentários"
            >
              <MessageCircle size={23} />
            </Link>
            <button
              type="button"
              onClick={() => toggle('save')}
              className={`flex h-12 w-12 items-center justify-center rounded-full ${
                saved[selected.id] ? 'bg-brand-primary text-bg-app' : 'bg-white/[0.12] text-white'
              }`}
              aria-label="Salvar"
            >
              <Bookmark size={23} fill={saved[selected.id] ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              onClick={share}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-white/[0.12] text-white"
              aria-label="Compartilhar"
            >
              <Share2 size={22} />
            </button>
          </div>

          {message && (
            <button
              type="button"
              onClick={() => setMessage(null)}
              className="absolute bottom-4 left-1/2 z-30 -translate-x-1/2 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-black"
            >
              {message}
            </button>
          )}
        </div>

        <aside className="border-t border-white/10 bg-[#111] p-3 lg:max-h-[680px] lg:overflow-y-auto lg:border-l lg:border-t-0">
          <div className="mb-3 flex items-center justify-between px-1">
            <p className="text-sm font-bold">Em alta no catálogo</p>
            <span className="text-xs font-semibold text-white/45">{videos.length} vídeos</span>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
            {videos.slice(0, 10).map((video) => {
              const active = video.id === selected.id;
              return (
                <button
                  key={video.id}
                  type="button"
                  onClick={() => setSelectedId(video.id)}
                  className={`group grid grid-cols-[82px_1fr] gap-3 rounded-2xl p-2 text-left transition-colors lg:grid-cols-[96px_1fr] ${
                    active ? 'bg-white/[0.12] ring-1 ring-brand-primary/70' : 'bg-white/[0.045] hover:bg-white/10'
                  }`}
                >
                  <span className="relative aspect-[9/16] overflow-hidden rounded-xl bg-black">
                    {video.thumbnailUrl ? (
                      <img src={video.thumbnailUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="grid h-full w-full place-items-center">
                        <Play size={24} className="text-white/30" />
                      </span>
                    )}
                    <span className="absolute bottom-1 left-1 rounded-full bg-black/70 px-1.5 py-0.5 text-[10px]">
                      {formatCount(video.viewCount)}
                    </span>
                  </span>
                  <span className="min-w-0 py-1">
                    <span className="line-clamp-2 text-sm font-bold leading-tight">{video.title}</span>
                    <span className="mt-1 block truncate text-xs text-white/50">{video.creator.name}</span>
                    <span className="mt-2 flex items-center gap-3 text-[11px] text-white/45">
                      <span>{formatCount(video.counts.likes)} curtidas</span>
                      <span>{formatCount(video.counts.comments)} com.</span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </section>
  );
}
