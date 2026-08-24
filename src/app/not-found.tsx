import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Dumbbell, MessageCircle, Newspaper, Salad, type LucideIcon } from "lucide-react";
import { ApexyIconBadge } from "@/components/brand/apexy-icon-badge";
import { BrandLogo } from "@/components/seo/brand-logo";
import { SiteFooter } from "@/components/site/site-footer";
import { createClient } from "@/lib/supabase/server";
import { getHomePathForRole, isValidRole } from "@/lib/auth/rbac";

/**
 * Pagina 404 custom — substitui o default Next.js generico.
 *
 * Renderiza com:
 *  - Status code 404 (Next.js gerencia automaticamente)
 *  - Brand consistency total (logo, paleta, tipografia)
 *  - Caminhos uteis pra reabilitar o usuario (em vez de dead end)
 *  - Reason text honest ("essa pagina nao existe" — nao culpa o usuario)
 *
 * UX: 4 caminhos primarios + 4 secundarios. Cobre 95% das jornadas
 * onde alguem cai aqui (search Google bug, link quebrado de email,
 * URL antiga compartilhada, typo).
 */

export const metadata: Metadata = {
  title: "Página não encontrada — Apexy Performance",
  description: "A página que você procurou não existe ou foi movida. Use os caminhos abaixo para continuar.",
  robots: { index: false, follow: true },
};

const PRIMARY_PATHS = [
  {
    icon: Salad,
    title: "Encontrar um nutricionista",
    description: "Marketplace de profissionais verificados",
    href: "/nutricionistas?especialidade=nutricionista",
  },
  {
    icon: Dumbbell,
    title: "Encontrar um personal trainer",
    description: "Treino guiado em 3D + acompanhamento",
    href: "/nutricionistas?especialidade=personal_trainer",
  },
  {
    icon: Newspaper,
    title: "Ler o blog",
    description: "Conteúdo sobre saúde, treino e nutrição",
    href: "/blog",
  },
  {
    icon: MessageCircle,
    title: "Falar com a equipe",
    description: "WhatsApp, email e canais oficiais",
    href: "/contato",
  },
];

const SECONDARY_LINKS = [
  { label: "Sobre a Apexy", href: "/sobre" },
  { label: "Press Kit", href: "/imprensa" },
  { label: "Para academias", href: "/academias" },
  { label: "Entrar na plataforma", href: "/login" },
];

export default async function NotFound() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profile && isValidRole(profile.role)) {
      redirect(getHomePathForRole(profile.role));
    }
  }

  return (
    <div data-design="2.0" className="min-h-screen bg-app-bg text-text-primary font-body antialiased flex flex-col">
      <header className="px-6 md:px-12 py-5">
        <Link href="/" className="inline-flex items-center" aria-label="Apexy — Início">
          <BrandLogo />
        </Link>
      </header>

      <main className="flex-1 px-6 md:px-12 py-16 md:py-24 flex flex-col items-center justify-center">
        <div className="max-w-3xl w-full text-center">
          {/* Hero */}
          <p className="font-mono text-[11px] uppercase tracking-[0.32em] text-brand-primary mb-4">
            Erro 404
          </p>
          <h1 className="font-syne text-5xl md:text-7xl font-extrabold tracking-tight leading-[1.05] mb-6">
            Essa página{" "}
            <span className="text-brand-primary">não existe.</span>
          </h1>
          <p className="text-lg md:text-xl text-[var(--color-muted)] max-w-xl mx-auto leading-relaxed mb-12">
            Ela pode ter sido movida, removida, ou o link que você seguiu está quebrado. Aqui vão alguns caminhos pra você continuar:
          </p>

          {/* Caminhos primários */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-12">
            {PRIMARY_PATHS.map((path) => (
              <Link
                key={path.href}
                href={path.href}
                className="group flex items-start gap-4 p-5 text-left rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] hover:border-brand-primary-soft-30 transition-colors"
              >
                <ApexyIconBadge icon={path.icon as LucideIcon} tone="lime" size="lg" active />
                <div className="flex-1 min-w-0">
                  <h2 className="font-syne text-base font-bold leading-tight mb-1 group-hover:text-brand-primary transition-colors">
                    {path.title} →
                  </h2>
                  <p className="text-sm text-[var(--color-muted)] leading-relaxed">
                    {path.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>

          {/* Links secundários */}
          <div className="flex flex-wrap gap-x-6 gap-y-3 justify-center text-sm text-[var(--color-muted)]">
            {SECONDARY_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="hover:text-brand-primary transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
