'use client';
import Link from 'next/link';
import { PlayCircle, Clock, Sparkles, GraduationCap, Star, Zap } from 'lucide-react';
import type { RecommendedTutorial } from '@/lib/academy/recommend';

export function TutorialRecommendCard({ tutorial, supabaseUrl }: { tutorial: RecommendedTutorial; supabaseUrl: string }) {
  const minutes = Math.floor(tutorial.duration_sec / 60);
  const seconds = Math.floor(tutorial.duration_sec % 60).toString().padStart(2, '0');

  const thumbUrl = tutorial.thumbnail_path
    ? `${supabaseUrl.replace(/\/$/, '')}/storage/v1/object/public/tutorial-thumbnails/${tutorial.thumbnail_path}`
    : tutorial.bunny_thumbnail_url ?? null;

  const continueHref = tutorial.resume_position_sec > 5
    ? `/ajuda/v/${tutorial.slug}?t=${tutorial.resume_position_sec}`
    : `/ajuda/v/${tutorial.slug}`;

  return (
    <Link
      href={continueHref}
      className="group relative flex flex-col rounded-2xl bg-[var(--material-card,rgba(255,255,255,0.03))] border border-[var(--color-border,rgba(255,255,255,0.08))] overflow-hidden hover:border-brand-primary/40 transition-colors"
    >
      <div className="relative aspect-video bg-black overflow-hidden">
        {thumbUrl ? (

          <img src={thumbUrl} alt={tutorial.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-brand-primary/20 to-transparent flex items-center justify-center">
            <GraduationCap className="size-12 text-brand-primary/40" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          {tutorial.is_from_specialist && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-primary text-black px-2 py-0.5 text-[10px] font-bold uppercase">
              <Sparkles className="size-3" /> Seu especialista
            </span>
          )}
          {tutorial.is_essential && !tutorial.is_from_specialist && (
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-400 text-black px-2 py-0.5 text-[10px] font-bold uppercase"><Star className="size-3" fill="currentColor" /> Essencial</span>
          )}
          {tutorial.kind === 'quick_tip' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-primary text-black px-2 py-0.5 text-[10px] font-bold uppercase"><Zap className="size-3" /> Quick</span>
          )}
        </div>
        <div className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/70 backdrop-blur px-2 py-1 text-xs text-white font-mono">
          <Clock className="size-3" /> {minutes}:{seconds}
        </div>
        <PlayCircle className="absolute inset-0 m-auto size-14 text-white/90 drop-shadow-lg opacity-0 group-hover:opacity-100 transition-opacity" />
        {tutorial.resume_pct > 0 && tutorial.resume_pct < 100 && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/10">
            <div className="h-full bg-brand-primary" style={{ width: `${tutorial.resume_pct}%` }} />
          </div>
        )}
      </div>
      <div className="p-3 space-y-1">
        <h3 className="font-syne text-sm font-bold line-clamp-2 group-hover:text-brand-primary transition-colors">
          {tutorial.title}
        </h3>
        {tutorial.description && (
          <p className="text-xs text-text-muted line-clamp-2">{tutorial.description}</p>
        )}
      </div>
    </Link>
  );
}

export function TutorialRecommendRow({
  title,
  tutorials,
  supabaseUrl,
  emptyMessage,
}: {
  title: string;
  tutorials: RecommendedTutorial[];
  supabaseUrl: string;
  emptyMessage?: string;
}) {
  if (tutorials.length === 0 && !emptyMessage) return null;
  return (
    <section className="space-y-3">
      <h2 className="font-syne text-lg font-bold">{title}</h2>
      {tutorials.length === 0 ? (
        <p className="text-sm text-text-muted">{emptyMessage}</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {tutorials.map((t) => (
            <TutorialRecommendCard key={t.id} tutorial={t} supabaseUrl={supabaseUrl} />
          ))}
        </div>
      )}
    </section>
  );
}

