'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Sparkles, X, Clock } from 'lucide-react';

type Rec = {
  id: string;
  slug: string;
  title: string;
  duration_sec: number;
  is_from_specialist: boolean;
  kind: 'long_form' | 'quick_tip';
  resume_position_sec: number;
};

type Props = {
  routeMatch: string; // ex: '/refeicoes/criar'
  storageKey?: string; // pra dismissal persistir por path
};

const DISMISS_TTL_HOURS = 24;

export function ContextualTutorialHint({ routeMatch, storageKey }: Props) {
  const [rec, setRec] = useState<Rec | null>(null);
  const [visible, setVisible] = useState(false);

  const key = storageKey ?? `apex:tutorial-hint:${routeMatch}`;

  useEffect(() => {
    // Check dismissal
    try {
      const dismissed = localStorage.getItem(key);
      if (dismissed) {
        const ts = Number(dismissed);
        if (Date.now() - ts < DISMISS_TTL_HOURS * 60 * 60 * 1000) return;
      }
    } catch { /* SSR/private mode */ }

    let cancelled = false;
    fetch(`/api/academy/recommend?route_match=${encodeURIComponent(routeMatch)}&limit=1`)
      .then((r) => r.json())
      .then((data: { recommendations?: Rec[] }) => {
        if (cancelled) return;
        const top = data.recommendations?.[0];
        if (top) {
          setRec(top);
          setVisible(true);
        }
      })
      .catch(() => { /* silent — recommendation é opcional */ });
    return () => { cancelled = true; };
  }, [routeMatch, key]);

  function dismiss() {
    try { localStorage.setItem(key, String(Date.now())); } catch { /* noop */ }
    setVisible(false);
  }

  if (!visible || !rec) return null;

  const minutes = Math.floor(rec.duration_sec / 60);
  const seconds = Math.floor(rec.duration_sec % 60).toString().padStart(2, '0');
  const href = rec.resume_position_sec > 5
    ? `/ajuda/v/${rec.slug}?t=${rec.resume_position_sec}`
    : `/ajuda/v/${rec.slug}`;

  return (
    <div className="fixed bottom-4 right-4 z-40 max-w-sm rounded-2xl bg-[var(--material-card,#1a1a1f)] border border-brand-primary/40 shadow-2xl p-3 animate-in slide-in-from-bottom-2">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-brand-primary/15 p-2 shrink-0">
          <Sparkles className="size-4 text-brand-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-brand-primary font-bold">
            {rec.is_from_specialist ? 'do seu especialista' : 'apex sugere'}
          </p>
          <p className="text-sm font-semibold line-clamp-2 mt-0.5">{rec.title}</p>
          <div className="mt-2 flex items-center gap-2">
            <Link
              href={href}
              className="inline-flex items-center gap-1 rounded-full bg-brand-primary px-3 py-1 text-xs font-semibold text-black"
              onClick={dismiss}
            >
              <Clock className="size-3" /> {minutes}:{seconds} · Assistir
            </Link>
            <button
              onClick={dismiss}
              className="text-[10px] text-text-muted hover:text-text-default"
            >
              Não agora
            </button>
          </div>
        </div>
        <button
          onClick={dismiss}
          aria-label="Fechar"
          className="rounded-full p-1 text-text-muted hover:bg-white/5"
        >
          <X className="size-3" />
        </button>
      </div>
    </div>
  );
}
