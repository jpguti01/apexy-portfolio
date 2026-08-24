import Link from "next/link";
import { BrandLogo } from "@/components/seo/brand-logo";

type NavKey = "profissionais" | "blog" | "para-profissionais" | "precos" | "academias" | "sobre" | "contato" | "english";

const NAV_ITEMS: { key: NavKey; label: string; href: string }[] = [
  { key: "profissionais", label: "Profissionais", href: "/nutricionistas" },
  { key: "para-profissionais", label: "Para profissionais", href: "/para-profissionais" },
  { key: "precos", label: "Preços", href: "/precos" },
  { key: "blog", label: "Blog", href: "/blog" },
  { key: "sobre", label: "Sobre", href: "/sobre" },
  { key: "contato", label: "Contato", href: "/contato" },
  { key: "english", label: "English", href: "/en" },
];

export function SiteHeader({ active }: { active?: NavKey } = {}) {
  return (
    <nav
      className="fixed top-0 inset-x-0 z-50 px-6 md:px-12 py-5 flex items-center justify-between border-b border-transparent backdrop-blur-md"
      style={{ background: "color-mix(in oklab, var(--color-bg) 70%, transparent)" }}
    >
      <Link href="/" className="inline-flex items-center" aria-label="Apexy — Início">
        <BrandLogo />
      </Link>
      <div className="hidden md:flex items-center gap-7 text-sm text-[var(--color-muted)]">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            className={
              active === item.key
                ? "text-[var(--color-text)] transition-colors"
                : "hover:text-[var(--color-text)] transition-colors"
            }
            aria-current={active === item.key ? "page" : undefined}
          >
            {item.label}
          </Link>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <Link
          href="/login"
          className="hidden sm:inline-flex items-center px-3.5 py-2 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)] transition-colors"
        >
          Entrar
        </Link>
        <Link
          href="/nutricionistas"
          className="inline-flex items-center px-4 py-2 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold text-sm hover:opacity-90 transition"
        >
          Começar →
        </Link>
      </div>
    </nav>
  );
}
