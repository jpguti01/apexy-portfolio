import Link from 'next/link';
import { Play, CheckCircle2 } from 'lucide-react';

type Props = {
  slug: string;
  title: string;
  duration_sec: number;
  thumbnail?: string | null;
  watched?: boolean;
};

function formatDuration(sec: number): string {
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s === 0 ? `${m}min` : `${m}m${s}s`;
}

export function TutorialCard({ slug, title, duration_sec, thumbnail, watched }: Props) {
  return (
    <Link
      href={`/ajuda/v/${slug}`}
      className="apex-card group flex flex-col gap-2 p-3 hover:bg-[var(--material-control)] transition-colors"
    >
      <div className="aspect-video w-full bg-[var(--material-control)] rounded-md overflow-hidden relative">
        {thumbnail ? (

          <img src={thumbnail} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Play size={20} className="text-text-faint" />
          </div>
        )}
        <div className="absolute bottom-1.5 right-1.5 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded">
          {formatDuration(duration_sec)}
        </div>
        {watched && (
          <div className="absolute top-1.5 right-1.5 bg-green-500/90 text-white text-[9px] px-1.5 py-0.5 rounded inline-flex items-center gap-1">
            <CheckCircle2 size={10} /> Assistido
          </div>
        )}
      </div>
      <h3 className="text-sm font-medium line-clamp-2 group-hover:text-brand-primary transition-colors">
        {title}
      </h3>
    </Link>
  );
}
