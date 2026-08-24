'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { useEffect, useState, useTransition } from 'react';
import {
  AtSign,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Heart,
  MessageCircle,
  MoreVertical,
  Play,
  Plus,
  Send,
  Share2,
  Smile,
  VolumeX,
  X,
} from 'lucide-react';
import type { MarketplaceVideoFeedItem } from '@/lib/marketplace/video-feed';
import { PulseSeedShowcase } from '@/components/catalog/seed-content-showcase';

type Surface = 'patient' | 'doctor';

interface Props {
  items: MarketplaceVideoFeedItem[];
  surface: Surface;
  viewerLoggedIn: boolean;
}

type Comment = {
  id: string;
  body: string;
  created_at: string;
  author: {
    name: string;
    avatar_url: string | null;
    handle: string | null;
  };
};

function formatCount(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1)}K`;
  return String(value);
}

function formatDate(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
  });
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

function profileHref(item: MarketplaceVideoFeedItem): string {
  if (item.creator.publicSlug) return `/nutricionistas/${item.creator.publicSlug}`;
  return item.creator.profileId ? `/especialistas/${item.creator.profileId}` : '/especialistas';
}

function itemHref(item: MarketplaceVideoFeedItem): string {
  return `/catalogo/c/${item.slug}`;
}

export function VerticalVideoFeed({ items, surface, viewerLoggedIn }: Props) {
  const [selectedId, setSelectedId] = useState(items[0]?.id ?? null);
  const selected = items.find((item) => item.id === selectedId) ?? items[0] ?? null;
  const creatorProfileId = selected?.creator.profileId ?? null;
  const creatorVideos = creatorProfileId
    ? items.filter((item) => item.creator.profileId === creatorProfileId)
    : [];

  if (items.length === 0) {
    return <PulseSeedShowcase surface={surface} compact className="min-h-[520px] border border-[var(--color-border)]" />;
  }

  return (
    <div className="overflow-hidden rounded-[28px] border border-white/10 bg-black text-white shadow-2xl">
      <div className="flex min-h-[720px] flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_440px]">
        <section className="relative min-h-[680px] bg-black">
          <div className="absolute left-4 right-4 top-4 z-20 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-primary">
                Apexy Vídeos
              </p>
              <h1 className="font-syne text-xl font-bold">
                {surface === 'doctor' ? 'Vitrine em vídeo' : 'Fitness feed'}
              </h1>
            </div>
            <div className="flex items-center gap-2">
              {surface === 'doctor' && (
                <Link
                  href="/marketplace/conteudo/videos/novo"
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-brand-primary px-4 text-sm font-semibold text-bg-app"
                >
                  <Plus size={16} /> Publicar
                </Link>
              )}
              <button
                type="button"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/15"
                aria-label="Mais opções"
              >
                <MoreVertical size={18} />
              </button>
            </div>
          </div>

          <div className="h-[720px] snap-y snap-mandatory overflow-y-auto scroll-smooth">
            {items.map((item, index) => (
              <VideoSlide
                key={item.id}
                item={item}
                index={index}
                total={items.length}
                active={selected?.id === item.id}
                viewerLoggedIn={viewerLoggedIn}
                onSelect={() => setSelectedId(item.id)}
                previousId={items[index - 1]?.id ?? null}
                nextId={items[index + 1]?.id ?? null}
                onJump={(id) => setSelectedId(id)}
              />
            ))}
          </div>
        </section>

        {selected && (
          <CommentsPanel
            item={selected}
            creatorVideos={creatorVideos}
            onSelectVideo={(id) => setSelectedId(id)}
            viewerLoggedIn={viewerLoggedIn}
          />
        )}
      </div>
    </div>
  );
}

function VideoSlide({
  item,
  index,
  total,
  active,
  viewerLoggedIn,
  onSelect,
  previousId,
  nextId,
  onJump,
}: {
  item: MarketplaceVideoFeedItem;
  index: number;
  total: number;
  active: boolean;
  viewerLoggedIn: boolean;
  onSelect: () => void;
  previousId: string | null;
  nextId: string | null;
  onJump: (id: string) => void;
}) {
  const [liked, setLiked] = useState(item.viewer.liked);
  const [saved, setSaved] = useState(item.viewer.saved);
  const [likeCount, setLikeCount] = useState(item.counts.likes);
  const [saveCount, setSaveCount] = useState(item.counts.saves);
  const [message, setMessage] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const interact = (action: 'like' | 'unlike' | 'save' | 'unsave') => {
    if (!viewerLoggedIn) {
      setMessage('Entre para interagir');
      return;
    }

    if (action === 'like') {
      setLiked(true);
      setLikeCount((v) => v + 1);
    } else if (action === 'unlike') {
      setLiked(false);
      setLikeCount((v) => Math.max(0, v - 1));
    } else if (action === 'save') {
      setSaved(true);
      setSaveCount((v) => v + 1);
    } else {
      setSaved(false);
      setSaveCount((v) => Math.max(0, v - 1));
    }

    startTransition(async () => {
      const res = await fetch('/api/catalog/interact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ content_id: item.id, action }),
      });
      if (!res.ok) setMessage('Não foi possível salvar a ação');
    });
  };

  const share = () => {
    const url = `${window.location.origin}${itemHref(item)}`;
    startTransition(async () => {
      await fetch('/api/catalog/interact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ content_id: item.id, action: 'share' }),
      }).catch(() => undefined);
    });

    if (navigator.share) {
      navigator.share({ title: item.title, url }).catch(() => undefined);
    } else {
      navigator.clipboard.writeText(url).then(() => setMessage('Link copiado'));
    }
  };

  const jumpTo = (id: string | null) => {
    if (!id) return;
    onJump(id);
    document
      .getElementById(`marketplace-video-${id}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  return (
    <article
      id={`marketplace-video-${item.id}`}
      className="relative flex h-[720px] snap-start items-center justify-center px-4 pt-20"
      onMouseEnter={onSelect}
      onFocus={onSelect}
      onPointerDown={onSelect}
    >
      <div className="absolute left-4 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-4 lg:flex">
        <button
          type="button"
          onClick={() => jumpTo(previousId)}
          disabled={!previousId}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-white/50"
          aria-label="Vídeo anterior"
        >
          <ChevronUp size={22} />
        </button>
        <button
          type="button"
          onClick={() => jumpTo(nextId)}
          disabled={!nextId}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-white"
          aria-label="Próximo vídeo"
        >
          <ChevronDown size={22} />
        </button>
      </div>

      <div className="relative flex h-[min(74vh,620px)] w-[min(78vw,360px)] items-center justify-center overflow-hidden rounded-[26px] bg-zinc-950 shadow-[0_25px_80px_rgba(0,0,0,0.65)] ring-1 ring-white/10">
        {item.videoUrl ? (
          <video
            src={item.videoUrl}
            poster={item.thumbnailUrl ?? undefined}
            playsInline
            muted
            loop
            controls
            preload={active ? 'metadata' : 'none'}
            className="h-full w-full object-cover"
            onPlay={onSelect}
          />
        ) : item.thumbnailUrl ? (
          <img src={item.thumbnailUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-zinc-900">
            <Play size={42} className="text-white/40" />
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/55 to-transparent p-4 pt-20">
          <Link href={profileHref(item)} className="pointer-events-auto inline-flex items-center gap-2">
            <Avatar name={item.creator.name} src={item.creator.avatarUrl} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{item.creator.name}</p>
              <p className="truncate text-[11px] text-white/60">
                {item.creator.specialty ?? 'Especialista'} · {formatDate(item.publishedAt)}
              </p>
            </div>
          </Link>
          <Link href={itemHref(item)} className="pointer-events-auto mt-3 block">
            <h2 className="line-clamp-2 font-syne text-lg font-bold leading-tight">{item.title}</h2>
          </Link>
          {item.description && (
            <p className="mt-2 line-clamp-2 text-sm leading-snug text-white/75">{item.description}</p>
          )}
          {item.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {item.tags.slice(0, 4).map((tag) => (
                <span key={tag.slug} className="text-xs font-semibold text-brand-primary">
                  #{tag.slug}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-black/45 px-2 py-1 text-[11px] text-white/80">
          <VolumeX size={13} /> mudo
        </div>
      </div>

      <div className="ml-3 flex flex-col items-center gap-4 md:ml-5">
        <Link href={profileHref(item)} aria-label={`Abrir perfil de ${item.creator.name}`}>
          <Avatar name={item.creator.name} src={item.creator.avatarUrl} size="lg" marked />
        </Link>
        <ActionButton
          label="Curtir"
          active={liked}
          count={likeCount}
          icon={<Heart size={24} fill={liked ? 'currentColor' : 'none'} />}
          onClick={() => interact(liked ? 'unlike' : 'like')}
        />
        <ActionButton
          label="Comentários"
          count={item.counts.comments}
          icon={<MessageCircle size={24} />}
          onClick={onSelect}
        />
        <ActionButton
          label="Salvar"
          active={saved}
          count={saveCount}
          icon={<Bookmark size={24} fill={saved ? 'currentColor' : 'none'} />}
          onClick={() => interact(saved ? 'unsave' : 'save')}
        />
        <ActionButton
          label="Compartilhar"
          count={item.counts.shares}
          icon={<Share2 size={24} />}
          onClick={share}
        />
      </div>

      <div className="absolute bottom-4 left-4 text-xs text-white/40">
        {index + 1}/{total}
      </div>
      {message && (
        <button
          type="button"
          onClick={() => setMessage(null)}
          className="absolute bottom-4 right-4 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-black shadow-xl"
        >
          {message}
        </button>
      )}
    </article>
  );
}

function ActionButton({
  label,
  count,
  icon,
  active = false,
  onClick,
}: {
  label: string;
  count: number;
  icon: ReactNode;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} className="group flex flex-col items-center gap-1">
      <span
        className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors ${
          active
            ? 'bg-brand-primary text-bg-app'
            : 'bg-white/10 text-white group-hover:bg-white/15'
        }`}
      >
        {icon}
      </span>
      <span className="text-[11px] font-bold text-white/85">{formatCount(count)}</span>
      <span className="sr-only">{label}</span>
    </button>
  );
}

function CommentsPanel({
  item,
  creatorVideos,
  viewerLoggedIn,
  onSelectVideo,
}: {
  item: MarketplaceVideoFeedItem;
  creatorVideos: MarketplaceVideoFeedItem[];
  viewerLoggedIn: boolean;
  onSelectVideo: (id: string) => void;
}) {
  const [tab, setTab] = useState<'comments' | 'creator'>('comments');
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [commentBody, setCommentBody] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [, startTransition] = useTransition();

  useEffect(() => {
    setComments(null);
    setCommentBody('');
    setMessage(null);
  }, [item.id]);

  useEffect(() => {
    if (tab !== 'comments') return;
    let cancelled = false;
    setLoading(true);
    fetch(`/api/catalog/comments?content_id=${item.id}&limit=30`)
      .then((res) => (res.ok ? res.json() : { comments: [] }))
      .then((json) => {
        if (!cancelled) setComments(json.comments ?? []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [item.id, reloadKey, tab]);

  const submitComment = () => {
    const body = commentBody.trim();
    if (!body) return;
    if (!viewerLoggedIn) {
      setMessage('Entre para comentar');
      return;
    }
    setCommentBody('');
    startTransition(async () => {
      const res = await fetch('/api/catalog/comments', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ content_id: item.id, body }),
      });
      if (!res.ok) {
        setMessage('Comentário não enviado');
        return;
      }
      setReloadKey((value) => value + 1);
    });
  };

  return (
    <aside className="flex min-h-[620px] flex-col border-t border-white/10 bg-[#1f1f1f] lg:border-l lg:border-t-0">
      <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <div className="flex gap-6">
          <button
            type="button"
            onClick={() => setTab('comments')}
            className={`border-b-2 pb-3 text-sm font-bold ${
              tab === 'comments' ? 'border-white text-white' : 'border-transparent text-white/50'
            }`}
          >
            Comentários
          </button>
          <button
            type="button"
            onClick={() => setTab('creator')}
            className={`border-b-2 pb-3 text-sm font-bold ${
              tab === 'creator' ? 'border-white text-white' : 'border-transparent text-white/50'
            }`}
          >
            Vídeos do Criador
          </button>
        </div>
        <Link
          href={itemHref(item)}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/70 hover:text-white"
          aria-label="Abrir página completa"
        >
          <X size={17} />
        </Link>
      </header>

      {tab === 'comments' ? (
        <>
          <div className="border-b border-white/10 px-5 py-4 text-center">
            <p className="text-sm font-bold">{formatCount(item.counts.comments)} comentários</p>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
            {loading && <p className="text-sm text-white/50">Carregando comentários...</p>}
            {!loading && comments && comments.length === 0 && (
              <p className="py-8 text-center text-sm text-white/50">
                Seja o primeiro a comentar nesse vídeo.
              </p>
            )}
            <div className="space-y-6">
              {comments?.map((comment) => (
                <article key={comment.id} className="flex gap-3">
                  <Avatar name={comment.author.name} src={comment.author.avatar_url} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">{comment.author.name || 'Apexy'}</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-white/90">
                      {comment.body}
                    </p>
                    <div className="mt-2 flex items-center gap-3 text-xs font-semibold text-white/45">
                      <span>{formatDate(comment.created_at)}</span>
                      <button type="button">Responder</button>
                    </div>
                  </div>
                  <button type="button" className="mt-2 text-white/45" aria-label="Curtir comentário">
                    <Heart size={17} />
                  </button>
                </article>
              ))}
            </div>
          </div>
          <footer className="border-t border-white/10 p-4">
            {message && <p className="mb-2 text-xs font-semibold text-brand-primary">{message}</p>}
            <div className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-2">
              <input
                value={commentBody}
                onChange={(event) => setCommentBody(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) submitComment();
                }}
                maxLength={1500}
                placeholder="Adicionar comentário..."
                className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-white/40 outline-none"
              />
              <AtSign size={18} className="text-white/70" />
              <Smile size={18} className="text-white/70" />
              <button
                type="button"
                onClick={submitComment}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-primary text-bg-app"
                aria-label="Enviar comentário"
              >
                <Send size={15} />
              </button>
            </div>
          </footer>
        </>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          <Link href={profileHref(item)} className="mb-5 flex items-center gap-3">
            <Avatar name={item.creator.name} src={item.creator.avatarUrl} size="lg" />
            <div>
              <p className="font-bold">{item.creator.name}</p>
              <p className="text-xs text-white/50">{item.creator.specialty ?? 'Especialista'}</p>
            </div>
          </Link>
          <div className="grid grid-cols-2 gap-3">
            {creatorVideos.map((video) => (
              <button
                key={video.id}
                type="button"
                onClick={() => {
                  onSelectVideo(video.id);
                  setTab('comments');
                  setReloadKey((value) => value + 1);
                }}
                className="group overflow-hidden rounded-2xl bg-white/5 text-left ring-1 ring-white/10"
              >
                <div className="relative aspect-[9/16] bg-black">
                  {video.thumbnailUrl ? (
                    <img src={video.thumbnailUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <Play size={28} className="text-white/30" />
                    </div>
                  )}
                  <div className="absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[10px]">
                    <Play size={11} fill="currentColor" />
                    {formatCount(video.viewCount)}
                  </div>
                </div>
                <p className="line-clamp-2 p-2 text-xs font-semibold text-white/90">{video.title}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}

function Avatar({
  name,
  src,
  size,
  marked = false,
}: {
  name: string;
  src: string | null;
  size: 'sm' | 'md' | 'lg';
  marked?: boolean;
}) {
  const sizeClass = size === 'sm' ? 'h-8 w-8 text-[10px]' : size === 'md' ? 'h-10 w-10 text-xs' : 'h-[52px] w-[52px] text-sm';
  return (
    <span className={`relative inline-flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/10 font-bold text-white ring-1 ring-white/15`}>
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : initials(name)}
      {marked && (
        <span className="absolute -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand-primary text-[10px] font-black text-bg-app ring-2 ring-black">
          +
        </span>
      )}
    </span>
  );
}
