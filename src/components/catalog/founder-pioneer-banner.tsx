import Link from 'next/link';
import { ArrowRight, Award, Sparkles, Video } from 'lucide-react';
import type { FounderPioneerStatus } from '@/lib/catalog/pioneer';
import { cn } from '@/lib/utils';

interface Props {
  status: FounderPioneerStatus;
  className?: string;
  compact?: boolean;
}

export function FounderPioneerBanner({ status, className, compact = false }: Props) {
  const remaining = Math.max(0, status.remaining);

  return (
    <section
      className={cn(
        'relative overflow-hidden rounded-[24px] border border-amber-300/25 bg-[linear-gradient(135deg,rgba(251,191,36,0.14),rgba(210,255,77,0.08),rgba(0,0,0,0))] p-4 text-text-primary',
        compact ? 'md:p-4' : 'md:p-5',
        className,
      )}
    >
      <div className="absolute -right-10 -top-12 h-36 w-36 rounded-full bg-amber-300/20 blur-3xl" />
      <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-300/15 text-amber-200 ring-1 ring-amber-300/30">
            <Award size={20} />
          </span>
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-[0.16em] text-amber-200">
              <Sparkles size={12} /> Fundadores Apexy
            </p>
            <h2 className="mt-1 font-syne text-lg font-black leading-tight md:text-xl">
              {status.claimed
                ? 'Você já garantiu seu selo Pioneiro.'
                : remaining > 0
                  ? `Restam apenas ${remaining} selos de Pioneiro.`
                  : 'Os selos de Pioneiro foram preenchidos.'}
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-text-muted">
              {status.claimed
                ? 'Seu perfil agora carrega uma marca permanente de quem ajudou a construir a comunidade desde o início.'
                : remaining > 0
                  ? 'Publique seu primeiro vídeo no Pulse ou uma receita válida para entrar no grupo inicial da comunidade.'
                  : 'Continue publicando para aparecer no Pulse, ganhar alcance e fortalecer sua vitrine dentro da Apexy.'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          <Link
            href="/catalogo/videos"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--material-control)] px-4 text-sm font-black text-text-primary ring-1 ring-[var(--color-border)]"
          >
            <Video size={15} /> Ver Pulse
          </Link>
          {!status.claimed && remaining > 0 && (
            <Link
              href="/criar"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-amber-300 px-4 text-sm font-black text-black shadow-[0_0_28px_rgba(251,191,36,0.38)] transition-transform hover:-translate-y-0.5 hover:shadow-[0_0_38px_rgba(251,191,36,0.5)] motion-safe:animate-pulse"
            >
              Criar conteúdo <ArrowRight size={15} />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
