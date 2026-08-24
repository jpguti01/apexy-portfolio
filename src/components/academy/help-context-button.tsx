'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { HelpCircle, Play } from 'lucide-react';

type Tutorial = {
  slug: string;
  title: string;
  duration_sec: number;
};

type Props = {
  menu: string; // 'agenda' | 'pacientes' | etc — used for /ajuda/m/[menu] link + filtering query
};

function formatDuration(sec: number): string {
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  return `${m}min`;
}

export function HelpContextButton({ menu }: Props) {
  const [open, setOpen] = useState(false);
  const [tutorials, setTutorials] = useState<Tutorial[] | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || tutorials !== null) return;
    fetch(`/api/academy/search?route=/${menu}`)
      .then((r) => r.json())
      .then((data: { results?: Array<{ tutorial_slug: string; title: string; duration_sec: number }> }) => {
        setTutorials(
          (data.results ?? []).map((r) => ({
            slug: r.tutorial_slug,
            title: r.title,
            duration_sec: r.duration_sec,
          })),
        );
      })
      .catch(() => setTutorials([]));
  }, [open, menu, tutorials]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label="Tutoriais sobre essa página"
        className="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-[var(--material-control)] text-text-muted hover:text-text-primary transition-colors"
      >
        <HelpCircle size={15} />
      </button>
      {open && (
        <div className="absolute right-0 top-9 z-40 w-72 apex-card material-bar p-3 rounded-xl shadow-lg">
          <p className="text-xs uppercase tracking-wider text-text-muted mb-2 font-semibold">
            Tutoriais
          </p>
          {tutorials === null ? (
            <p className="text-xs text-text-faint">Carregando...</p>
          ) : tutorials.length === 0 ? (
            <p className="text-xs text-text-muted">Nada específico — abrir Central de ajuda.</p>
          ) : (
            <ul className="space-y-1">
              {tutorials.slice(0, 5).map((t) => (
                <li key={t.slug}>
                  <Link
                    href={`/ajuda/v/${t.slug}`}
                    className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[var(--material-control)] text-sm"
                    onClick={() => setOpen(false)}
                  >
                    <Play size={11} className="flex-shrink-0 text-brand-primary" />
                    <span className="flex-1 truncate">{t.title}</span>
                    <span className="text-[10px] text-text-faint">{formatDuration(t.duration_sec)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-2 pt-2 border-t border-[var(--color-border)]">
            <Link
              href={`/ajuda/m/${menu}`}
              className="text-xs text-brand-primary hover:underline"
              onClick={() => setOpen(false)}
            >
              Ver todos →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
