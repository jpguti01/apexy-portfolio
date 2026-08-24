import Link from "next/link";

const FOOTER_LINKS = [
  { label: "Profissionais", href: "/nutricionistas" },
  { label: "Para profissionais", href: "/para-profissionais" },
  { label: "Preços", href: "/precos" },
  { label: "Blog", href: "/blog" },
  { label: "Sobre", href: "/sobre" },
  { label: "Contato", href: "/contato" },
  { label: "Imprensa", href: "/imprensa" },
  { label: "English", href: "/en" },
  { label: "Privacidade", href: "/legal/privacidade" },
  { label: "Termos", href: "/legal/termos" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--color-border)] px-6 md:px-12 py-10 text-sm text-[var(--color-muted)]">
      <div className="max-w-5xl mx-auto flex flex-wrap gap-x-8 gap-y-3 items-center justify-between">
        <div>© {new Date().getFullYear()} Apexy Performance. Todos os direitos reservados.</div>
        <div className="flex gap-6 flex-wrap">
          {FOOTER_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-[var(--color-text)]">
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
