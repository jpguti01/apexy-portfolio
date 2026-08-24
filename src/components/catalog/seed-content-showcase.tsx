import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Clock3,
  Dumbbell,
  Flame,
  Plus,
  Salad,
  Sparkles,
  Video,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  SEED_PULSE_CONTENT,
  SEED_RECIPE_CONTENT,
  SEED_WORKOUT_CONTENT,
  type SeedContentItem,
} from '@/lib/catalog/seed-content';

const accentMap: Record<SeedContentItem['accent'], {
  poster: string;
  glow: string;
  chip: string;
}> = {
  lime: {
    poster: 'from-brand-primary/45 via-brand-primary/16 to-zinc-950',
    glow: 'bg-brand-primary/30',
    chip: 'bg-brand-primary/15 text-brand-primary ring-brand-primary/30',
  },
  violet: {
    poster: 'from-violet-500/40 via-purple-500/16 to-zinc-950',
    glow: 'bg-violet-400/25',
    chip: 'bg-violet-400/15 text-violet-200 ring-violet-300/25',
  },
  amber: {
    poster: 'from-amber-400/35 via-orange-500/16 to-zinc-950',
    glow: 'bg-amber-400/25',
    chip: 'bg-amber-400/15 text-amber-200 ring-amber-300/25',
  },
  rose: {
    poster: 'from-rose-400/35 via-pink-500/16 to-zinc-950',
    glow: 'bg-rose-400/25',
    chip: 'bg-rose-400/15 text-rose-200 ring-rose-300/25',
  },
};

function SeedPoster({
  item,
  kind,
  dense = false,
}: {
  item: SeedContentItem;
  kind: 'pulse' | 'recipe' | 'workout';
  dense?: boolean;
}) {
  const accent = accentMap[item.accent];
  const Icon = kind === 'recipe' ? Salad : kind === 'workout' ? Dumbbell : Video;
  return (
    <article className="group min-w-0 overflow-hidden rounded-[22px] bg-white/[0.045] p-2 text-left ring-1 ring-white/10 transition-transform hover:-translate-y-0.5 hover:bg-white/[0.075]">
      <div
        className={cn(
          'relative overflow-hidden rounded-[18px] bg-gradient-to-br',
          kind === 'pulse' ? 'aspect-[9/14]' : 'aspect-[4/3]',
          accent.poster,
        )}
      >
        <span className={cn('absolute -right-8 -top-8 h-28 w-28 rounded-full blur-2xl', accent.glow)} />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/45 px-2 py-1 text-[10px] font-bold text-white/85">
          <Icon size={12} />
          {item.metric}
        </span>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/55 to-transparent p-3 pt-14">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/50">
            {item.kicker}
          </p>
          <h3 className="mt-1 line-clamp-2 font-syne text-base font-black leading-tight text-white">
            {item.title}
          </h3>
          {!dense && (
            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-white/65">
              {item.description}
            </p>
          )}
        </div>
      </div>
      <div className="px-1 pb-1 pt-3">
        <p className="text-xs font-semibold text-white/70">{item.creator}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {item.tags.slice(0, 3).map((tag) => (
            <span key={tag} className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold ring-1', accent.chip)}>
              #{tag}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}

export function PulseSeedShowcase({
  surface = 'patient',
  compact = false,
  className,
}: {
  surface?: 'patient' | 'doctor';
  compact?: boolean;
  className?: string;
}) {
  const publishHref = surface === 'doctor'
    ? '/marketplace/conteudo/videos/novo'
    : '/criar/publicar/video';

  return (
    <section className={cn('relative overflow-hidden rounded-[28px] bg-black text-white', className)}>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(210,255,77,0.18),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(168,85,247,0.14),transparent_34%)]" />
      <div className={cn('relative grid gap-6 p-5 md:p-7', !compact && 'lg:grid-cols-[0.85fr_1.15fr] lg:items-center')}>
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-primary/30 bg-brand-primary/10 px-3 py-1 text-xs font-black uppercase tracking-[0.14em] text-brand-primary">
            <Sparkles size={13} /> Conteúdo semente
          </span>
          <h2 className="mt-4 font-syne text-3xl font-black leading-tight md:text-4xl">
            A pista do Apexy Pulse já começa viva.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-white/65 md:text-base">
            Modelos internos mostram o padrão esperado: execução clara, legenda útil, hashtags e uma CTA simples para a comunidade publicar sem travar.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              href="/catalogo/videos"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-black text-black"
            >
              Abrir vídeos <ArrowRight size={16} />
            </Link>
            <Link
              href={publishHref}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-primary px-4 text-sm font-black text-bg-app"
            >
              <Plus size={16} /> Publicar
            </Link>
          </div>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-amber-400/10 px-3 py-1.5 text-xs font-bold text-amber-200 ring-1 ring-amber-300/25">
            <Award size={14} /> Fundadores Apexy: primeiros posts podem ganhar selo Pioneiro.
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {SEED_PULSE_CONTENT.map((item) => (
            <SeedPoster key={item.id} item={item} kind="pulse" dense={compact} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function RecipeSeedShowcase({ className }: { className?: string }) {
  return (
    <section className={cn('px-4 pb-28 pt-6', className)}>
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-brand-primary/10 px-3 py-1 text-xs font-black uppercase tracking-[0.14em] text-brand-primary ring-1 ring-brand-primary/25">
            <Salad size={14} /> Receitas modelo
          </span>
          <h2 className="mt-4 font-syne text-3xl font-black leading-tight text-text-primary">
            Qual é o seu prato secreto para bater os macros?
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-text-muted">
            Seja o primeiro a compartilhar sua receita aqui. A Equipe Apexy já deixou exemplos de formato para inspirar: objetivo claro, macros visíveis e preparo rápido.
          </p>
          <Link
            href="/criar/publicar/recipe"
            className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-brand-primary px-4 text-sm font-black text-bg-app"
          >
            <Plus size={16} /> Publicar receita
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {SEED_RECIPE_CONTENT.map((item) => (
            <SeedPoster key={item.id} item={item} kind="recipe" />
          ))}
        </div>
      </div>
    </section>
  );
}

export function WorkoutSeedShowcase({ className }: { className?: string }) {
  return (
    <section className={cn('px-4 pb-28 pt-6', className)}>
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-brand-primary/10 px-3 py-1 text-xs font-black uppercase tracking-[0.14em] text-brand-primary ring-1 ring-brand-primary/25">
            <Dumbbell size={14} /> Treinos modelo
          </span>
          <h2 className="mt-4 font-syne text-3xl font-black leading-tight text-text-primary">
            A comunidade Apexy quer ver sua rotina de hoje.
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-text-muted">
            Publique um treino com séries, repetições e objetivo. Os primeiros modelos mostram como deixar a execução simples para quem vai salvar.
          </p>
          <Link
            href="/criar/publicar/workout"
            className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-brand-primary px-4 text-sm font-black text-bg-app"
          >
            <Plus size={16} /> Publicar treino
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {SEED_WORKOUT_CONTENT.map((item) => (
            <SeedPoster key={item.id} item={item} kind="workout" />
          ))}
        </div>
      </div>
    </section>
  );
}

export function EmptyCreationInvite({
  title,
  body,
  href,
  cta,
}: {
  title: string;
  body: string;
  href: string;
  cta: string;
}) {
  return (
    <div className="rounded-2xl border border-brand-primary/30 bg-brand-primary/5 p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-primary/15 text-brand-primary">
          <Flame size={18} />
        </span>
        <div className="min-w-0">
          <h3 className="font-syne text-base font-black text-text-primary">{title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-text-muted">{body}</p>
          <Link
            href={href}
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-brand-primary px-4 text-sm font-black text-bg-app"
          >
            {cta} <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function SeedQualityChecklist() {
  const items = ['Formato curto', 'Hashtags claras', 'Beneficio explicito'];
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <span
          key={item}
          className="inline-flex items-center gap-1 rounded-full bg-white/[0.08] px-2.5 py-1 text-[11px] font-bold text-white/70 ring-1 ring-white/10"
        >
          <Clock3 size={12} /> {item}
        </span>
      ))}
    </div>
  );
}
