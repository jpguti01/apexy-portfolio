import Link from "next/link";
import { BrandLogo } from "@/components/seo/brand-logo";
import { MarketTrackedLink } from "@/components/seo/market-tracked-link";

export type MarketNavLink = {
  label: string;
  href: string;
};

export function MarketHeader({
  homeHref,
  links,
  loginLabel,
  cta,
  analytics,
}: {
  homeHref: string;
  links: MarketNavLink[];
  loginLabel: string;
  cta: MarketNavLink;
  analytics?: { market: string; route: string; intent: string };
}) {
  return (
    <nav
      className="fixed top-0 inset-x-0 z-50 px-6 md:px-12 py-5 flex items-center justify-between border-b border-transparent backdrop-blur-md"
      style={{ background: "color-mix(in oklab, var(--color-bg) 70%, transparent)" }}
    >
      <Link href={homeHref} className="inline-flex items-center" aria-label="Apexy">
        <BrandLogo />
      </Link>
      <div className="hidden md:flex items-center gap-7 text-sm text-[var(--color-muted)]">
        {links.map((link) => (
          <Link key={link.href} href={link.href} className="hover:text-[var(--color-text)] transition-colors">
            {link.label}
          </Link>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <Link
          href="/login"
          className="hidden sm:inline-flex items-center px-3.5 py-2 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)] transition-colors"
        >
          {loginLabel}
        </Link>
        {analytics ? (
          <MarketTrackedLink
            href={cta.href}
            analytics={{
              ...analytics,
              placement: "header_cta",
              label: cta.label,
            }}
            className="inline-flex items-center px-4 py-2 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold text-sm hover:opacity-90 transition"
          >
            {cta.label}
          </MarketTrackedLink>
        ) : (
          <Link
            href={cta.href}
            className="inline-flex items-center px-4 py-2 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold text-sm hover:opacity-90 transition"
          >
            {cta.label}
          </Link>
        )}
      </div>
    </nav>
  );
}

export function MarketFooter({
  links,
  legal,
}: {
  links: MarketNavLink[];
  legal: string;
}) {
  return (
    <footer className="border-t border-[var(--color-border)] px-6 md:px-12 py-10 text-sm text-[var(--color-muted)]">
      <div className="max-w-6xl mx-auto flex flex-wrap gap-x-8 gap-y-3 items-center justify-between">
        <div>{legal}</div>
        <div className="flex gap-6 flex-wrap">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-[var(--color-text)]">
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
