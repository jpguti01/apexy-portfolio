import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/json-ld";
import { MarketFooter, MarketHeader, type MarketNavLink } from "@/components/seo/market-page-shell";
import { MarketTrackedLink } from "@/components/seo/market-tracked-link";
import { faqSchema, schemaGraph, webPageSchema } from "@/lib/seo/json-ld";
import { languageAlternatesFor } from "@/lib/seo/markets";
import { formatSubscriptionPrice, resolveSubscriptionPrice } from "@/lib/pricing/catalog";

const TITLE = "Apexy Performance for the United States | Nutrition, training, and health coaching";
const DESCRIPTION =
  "Apexy is a global health, nutrition, and training app for patients and verified professionals. English UX, USD pricing, imperial units for the US, and local settings for Brazil.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/en",
    languages: languageAlternatesFor("home"),
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/en",
    type: "website",
    locale: "en_US",
    alternateLocale: ["pt_BR"],
  },
};

const NAV_LINKS: MarketNavLink[] = [
  { label: "Marketplace", href: "/nutricionistas" },
  { label: "Pricing", href: "/en/pricing" },
  { label: "For coaches", href: "/signup-pro" },
  { label: "Brazil", href: "/" },
];

const FOOTER_LINKS: MarketNavLink[] = [
  { label: "Pricing", href: "/en/pricing" },
  { label: "Nutrition coaching app", href: "/en/nutrition-coaching-app" },
  { label: "Personal trainer app", href: "/en/personal-trainer-app" },
  { label: "Fitness coach software", href: "/en/fitness-coach-software" },
  { label: "Professionals", href: "/nutricionistas" },
  { label: "Privacy", href: "/legal/privacidade" },
  { label: "Terms", href: "/legal/termos" },
  { label: "Contact", href: "/contato" },
];

const FAQ = [
  {
    question: "Does Apexy work in the United States?",
    answer:
      "Yes. The US experience uses English, USD pricing, and imperial units by default. Users can still switch language, country, and unit preferences from their account settings.",
  },
  {
    question: "Can Apexy still serve users in Brazil?",
    answer:
      "Yes. Brazil remains the primary Portuguese market with BRL pricing, metric units, PIX-first flows, and Brazilian nutrition references such as TACO and local food brands.",
  },
  {
    question: "What happens when a country does not have a dedicated price book?",
    answer:
      "Apexy falls back to the universal USD price book while preserving local language and unit preferences whenever they are supported. This lets the product stay usable globally without blocking unsupported countries.",
  },
  {
    question: "Is Apexy a replacement for a nutritionist or trainer?",
    answer:
      "No. Apexy is infrastructure and AI assistance for care. Nutrition plans, clinical decisions, and professional guidance remain the responsibility of verified human professionals.",
  },
];

export default function EnglishMarketPage() {
  const analytics = { market: "US", route: "/en", intent: "market_home" };
  const usPro = resolveSubscriptionPrice({
    audience: "doctor",
    tier: "pro",
    period: "monthly",
    country: "US",
  });
  const brPro = resolveSubscriptionPrice({
    audience: "doctor",
    tier: "pro",
    period: "monthly",
    country: "BR",
  });

  return (
    <div data-design="2.0" className="min-h-screen bg-app-bg text-text-primary font-body antialiased">
      <JsonLd
        data={schemaGraph([
          webPageSchema({
            title: TITLE,
            description: DESCRIPTION,
            url: "/en",
            language: "en-US",
          }),
          faqSchema(FAQ),
        ])}
      />

      <MarketHeader
        homeHref="/en"
        links={NAV_LINKS}
        loginLabel="Log in"
        cta={{ label: "Start free", href: "/login" }}
        analytics={analytics}
      />

      <main>
        <section className="px-6 md:px-12 pt-32 pb-16 md:pb-24">
          <div className="max-w-6xl mx-auto grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] font-bold rounded-full px-2.5 py-1 bg-brand-primary-soft-15 text-brand-primary border border-brand-primary-soft-30 mb-6">
                US and Brazil ready
              </span>
              <h1 className="font-syne text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.05] mb-6">
                One health platform, localized for real markets.
              </h1>
              <p className="text-lg md:text-xl text-[var(--color-muted)] max-w-2xl leading-relaxed">
                Apexy connects patients with verified nutritionists, trainers, and health professionals.
                The app adapts language, country, pricing, and measurement defaults so a visitor in Sao
                Paulo and a visitor in New York do not feel like they landed in the wrong product.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <MarketTrackedLink
                  href="/login"
                  analytics={{
                    ...analytics,
                    placement: "hero_primary",
                    label: "Create a free account",
                  }}
                  className="inline-flex items-center px-7 py-3.5 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold hover:opacity-90 transition"
                >
                  Create a free account
                </MarketTrackedLink>
                <MarketTrackedLink
                  href="/en/pricing"
                  analytics={{
                    ...analytics,
                    placement: "hero_secondary",
                    label: "See US pricing",
                  }}
                  className="inline-flex items-center px-6 py-3.5 rounded-full border border-[var(--color-border)] text-[var(--color-text)] hover:border-brand-primary-soft-30 transition"
                >
                  See US pricing
                </MarketTrackedLink>
              </div>
            </div>

            <div className="grid gap-4">
              <MarketCard
                label="United States"
                title="English, USD, imperial units"
                body={`Professional plans start at ${formatSubscriptionPrice(usPro, "en-US")} per month. Visitors from the US receive English and imperial defaults.`}
              />
              <MarketCard
                label="Brazil"
                title="Portuguese, BRL, metric units"
                body={`Brazil remains native: PIX-first flows, Portuguese content, metric units, and Pro from ${formatSubscriptionPrice(brPro, "pt-BR")} per month.`}
              />
              <MarketCard
                label="Global fallback"
                title="Country-aware by default"
                body="Unsupported countries use the universal USD price book while the app keeps supported language, country, and unit preferences."
              />
            </div>
          </div>
        </section>

        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-6xl mx-auto">
            <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-10">
              Built for international discovery
            </h2>
            <div className="grid gap-5 md:grid-cols-3">
              <Feature
                title="Stable SEO URLs"
                body="Brazilian visitors can land on Portuguese pages, while English-speaking users and search engines can index dedicated English pages."
              />
              <Feature
                title="Local commercial context"
                body="Pricing, currency, unit system, and country defaults are resolved before checkout so the offer matches the market."
              />
              <Feature
                title="Human care stays human"
                body="Apex AI helps with logging, follow-up, and assistance, but verified professionals remain central to care and plan decisions."
              />
            </div>
          </div>
        </section>

        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-6xl mx-auto grid gap-8 lg:grid-cols-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-brand-primary font-bold mb-4">
                For patients
              </p>
              <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-4">
                A free app for plans, workouts, nutrition logs, and progress.
              </h2>
              <p className="text-[var(--color-muted)] leading-relaxed">
                Patients can use Apexy as a daily health cockpit: meal logging, workout execution,
                check-ins, progress tracking, and appointments with professionals when they need guidance.
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-brand-primary font-bold mb-4">
                For professionals
              </p>
              <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-4">
                A lightweight operating system for coaching and care.
              </h2>
              <p className="text-[var(--color-muted)] leading-relaxed">
                Nutritionists, trainers, and health professionals can manage clients, plans, payments,
                content, follow-ups, and marketplace presence from the same system.
              </p>
            </div>
          </div>
        </section>

        <section className="px-6 md:px-12 py-20 md:py-32 border-t border-[var(--color-border)] text-center">
          <div className="max-w-3xl mx-auto">
            <h2 className="font-syne text-3xl md:text-5xl font-extrabold tracking-tight mb-6 leading-tight">
              Start in the right market from the first click.
            </h2>
            <p className="text-[var(--color-muted)] mb-8 leading-relaxed">
              Use English and USD for the United States, Portuguese and BRL for Brazil, and a global fallback for everyone else.
            </p>
            <MarketTrackedLink
              href="/login"
              analytics={{
                ...analytics,
                placement: "closing_cta",
                label: "Start free",
              }}
              className="inline-flex items-center px-8 py-4 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold text-lg hover:opacity-90 transition"
            >
              Start free
            </MarketTrackedLink>
          </div>
        </section>
      </main>

      <MarketFooter links={FOOTER_LINKS} legal={`© ${new Date().getFullYear()} Apexy Performance.`} />
    </div>
  );
}

function MarketCard({ label, title, body }: { label: string; title: string; body: string }) {
  return (
    <article className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-6">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-brand-primary font-bold mb-3">
        {label}
      </p>
      <h2 className="font-syne text-2xl font-extrabold mb-3">{title}</h2>
      <p className="text-sm text-[var(--color-muted)] leading-relaxed">{body}</p>
    </article>
  );
}

function Feature({ title, body }: { title: string; body: string }) {
  return (
    <article className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-6">
      <h3 className="font-syne text-lg font-bold mb-2">{title}</h3>
      <p className="text-sm text-[var(--color-muted)] leading-relaxed">{body}</p>
    </article>
  );
}
