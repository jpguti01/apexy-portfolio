import Link from 'next/link';
import { Sparkles } from 'lucide-react';

/**
 * Catálogo Fase 2 — empty state para `/catalogo/seguindo`.
 *
 * Renderizado quando o viewer ainda não segue ninguém OU quando os criadores
 * que ele segue não têm publicações ainda. Mantemos a copy genérica porque o
 * efeito prático para o usuário é o mesmo: o feed está vazio e ele precisa
 * descobrir mais criadores. CTA leva ao `/catalogo` (Início) onde a Fase 1
 * mostra publicações populares.
 */
export function FollowingEmptyState() {
  return (
    <div
      role="status"
      className="mx-auto max-w-md px-6 py-16 text-center"
    >
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-app-bg2 border border-border-subtle">
        <Sparkles size={28} aria-hidden className="text-brand-accent" />
      </div>
      <h2 className="mt-5 font-syne text-[18px] font-bold text-text-primary">
        Você ainda não segue ninguém
      </h2>
      <p className="mt-2 text-[13px] leading-relaxed text-text-muted">
        Descubra criadores no catálogo e siga os que combinam com você. Quando
        eles publicarem novidades, vão aparecer aqui.
      </p>
      <Link
        href="/catalogo"
        className="mt-6 inline-flex h-10 items-center justify-center rounded-full bg-brand-primary px-5 text-[13px] font-semibold text-on-primary transition-colors hover:bg-brand-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-app-bg"
      >
        Descubra criadores
      </Link>
    </div>
  );
}
