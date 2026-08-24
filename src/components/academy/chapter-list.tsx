'use client';
import { Play } from 'lucide-react';

type Chapter = {
  slug: string;
  title: string;
  start_sec: number;
};

type Props = {
  chapters: Chapter[];
  currentSec?: number;
  onSelect: (sec: number) => void;
};

function formatTimestamp(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function ChapterList({ chapters, currentSec, onSelect }: Props) {
  if (chapters.length === 0) return null;

  return (
    <ul className="space-y-1">
      {chapters.map((c, i) => {
        const next = chapters[i + 1];
        const isCurrent =
          currentSec !== undefined &&
          currentSec >= c.start_sec &&
          (next ? currentSec < next.start_sec : true);
        return (
          <li key={c.slug}>
            <button
              type="button"
              onClick={() => onSelect(c.start_sec)}
              className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-left text-sm transition-colors ${
                isCurrent
                  ? 'bg-brand-primary/15 text-brand-primary'
                  : 'hover:bg-[var(--material-control)] text-text-primary'
              }`}
            >
              <span className="font-mono text-[10px] text-text-faint w-10 flex-shrink-0">
                {formatTimestamp(c.start_sec)}
              </span>
              <Play size={10} className="flex-shrink-0" />
              <span className="flex-1 truncate">{c.title}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
