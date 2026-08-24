'use client';
import { useState } from 'react';
import { Play } from 'lucide-react';

interface Props {
  videoUrl: string;
  thumbnailUrl: string | null;
  title: string;
  durationSeconds?: number | null;
}

function formatDuration(s: number | null | undefined): string | null {
  if (!s || s < 1) return null;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

export function VideoPlayer({ videoUrl, thumbnailUrl, title, durationSeconds }: Props) {
  const [started, setStarted] = useState(false);
  const duration = formatDuration(durationSeconds);

  if (!started && thumbnailUrl) {
    return (
      <button
        type="button"
        onClick={() => setStarted(true)}
        className="relative block w-full bg-black rounded-2xl overflow-hidden aspect-video group"
        aria-label={`Reproduzir ${title}`}
      >
        { }
        <img
          src={thumbnailUrl}
          alt=""
          className="w-full h-full object-cover"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-black/30 flex items-center justify-center group-hover:bg-black/40 transition-colors">
          <div className="w-16 h-16 rounded-full bg-brand-primary text-bg-app flex items-center justify-center shadow-2xl">
            <Play size={28} fill="currentColor" />
          </div>
        </div>
        {duration && (
          <span className="absolute bottom-2 right-2 text-[10px] px-1.5 py-0.5 rounded bg-black/70 text-white font-mono">
            {duration}
          </span>
        )}
      </button>
    );
  }

  return (
    <div className="rounded-2xl overflow-hidden bg-black">
      { }
      <video
        src={videoUrl}
        controls
        autoPlay={started}
        playsInline
        preload="metadata"
        poster={thumbnailUrl ?? undefined}
        className="w-full aspect-video"
      >
        Seu navegador não suporta vídeo HTML5.
      </video>
    </div>
  );
}
