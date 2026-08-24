'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Play } from 'lucide-react';

type Props = {
  href: string; // /ajuda/v/[slug]?t=<sec>
};

type Preview = {
  slug: string;
  title: string;
  duration_sec: number;
  thumbnail: string | null;
  chapters: { slug: string; title: string; start_sec: number }[];
};

function formatDuration(sec: number): string {
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s === 0 ? `${m}min` : `${m}m${s}s`;
}

function parseHref(href: string): { slug: string | null; t: number | null } {
  try {
    const u = new URL(href, 'http://x.local');
    const m = u.pathname.match(/^\/ajuda\/v\/([^/]+)$/);
    if (!m) return { slug: null, t: null };
    const tParam = u.searchParams.get('t');
    const t = tParam ? Number(tParam) : null;
    return { slug: m[1], t: t && Number.isFinite(t) ? t : null };
  } catch {
    return { slug: null, t: null };
  }
}

export function TutorialLinkPreviewClient({ href }: Props) {
  const { slug, t } = parseHref(href);
  const [preview, setPreview] = useState<Preview | null | 'loading' | 'error'>('loading');

  useEffect(() => {
    if (!slug) {
      setPreview('error');
      return;
    }
    let cancelled = false;
    fetch(`/api/academy/preview/${slug}`)
      .then(async (r) => (r.ok ? ((await r.json()) as Preview) : null))
      .then((data) => {
        if (!cancelled) setPreview(data ?? 'error');
      })
      .catch(() => {
        if (!cancelled) setPreview('error');
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (!slug) {
    return <Link href={href} className="text-brand-primary underline">{href}</Link>;
  }

  if (preview === 'loading') {
    return (
      <Link href={href} className="text-brand-primary underline inline-flex items-center gap-1">
        <Play size={11} /> Abrir tutorial
      </Link>
    );
  }
  if (preview === 'error' || preview === null) {
    return <Link href={href} className="text-brand-primary underline">Abrir tutorial</Link>;
  }

  const matchingChapter =
    t !== null
      ? preview.chapters.find((c, i) => {
          const next = preview.chapters[i + 1];
          return t >= c.start_sec && (next ? t < next.start_sec : true);
        })
      : null;

  const displayTitle = matchingChapter ? matchingChapter.title : preview.title;

  return (
    <Link
      href={href}
      className="not-prose my-2 inline-flex items-center gap-3 apex-card p-2 hover:bg-[var(--material-control)] transition-colors max-w-md"
    >
      <div className="w-20 h-12 rounded-md overflow-hidden flex-shrink-0 bg-[var(--material-control)] flex items-center justify-center">
        {preview.thumbnail ? (

          <img src={preview.thumbnail} alt="" className="w-full h-full object-cover" />
        ) : (
          <Play size={14} className="text-text-faint" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-text-faint">Tutorial</p>
        <p className="text-sm font-medium line-clamp-1">{displayTitle}</p>
        <p className="text-[10px] text-text-muted">{formatDuration(preview.duration_sec)}</p>
      </div>
      <Play size={14} className="text-brand-primary flex-shrink-0" />
    </Link>
  );
}
