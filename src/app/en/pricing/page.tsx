import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/json-ld";
import { MarketFooter, MarketHeader, type MarketNavLink } from "@/components/seo/market-page-shell";
import { MarketTrackedLink } from "@/components/seo/market-tracked-link";
import { faqSchema, schemaGraph, webPageSchema } from "@/lib/seo/json-ld";
import { languageAlternatesFor } from "@/lib/seo/markets";
import { formatSubscriptionPrice, resolveSubscriptionPrice } from "@/lib/pricing/catalog";

const TITLE = "Apexy Pricing for the United States | USD plans for professionals";
const DESCRIPTION =
  "Apexy US pricing: free for patients, Pro from $15/month for professionals, Master from $39/month with lower marketplace commission and premium growth tools.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/en/pricing",
    languages: languageAlternatesFor("pricing"),
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/en/pricing",
    type: "website",
    locale: "en_US",
    alternateLocale: ["pt_BR"],
  },
};

const NAV_LINKS: MarketNavLink[] = [
  { label: "Home", href: "/en" },
  { label: "Marketplace", href: "/nutricionistas" },
  { label: "Brazil pricing", href: "/precos" },
];

const FOOTER_LINKS: MarketNavLink[] = [
  { label: "Home", href: "/en" },
  { label: "Fitness coach software", href: "/en/fitness-coach-software" },
  { label: "Personal trainer app", href: "/en/personal-trainer-app" },
  { label: "Brazil", href: "/" },
  { label: "Privacy", href: "/legal/privacidade" },
  { label: "Terms", href: "/legal/termos" },
  { label: "Contact", href: "/contato" },
];

const FAQ = [
  {
    question: "Is Apexy free for patients?",
    answer:
      "Yes. Patient accounts are free. Patients only pay professionals directly when they book appointments or subscribe to a professional service.",
  },
  {
    question: "Why does the US page show USD?",
    answer:
      "Apexy resolves pricing from the visitor country or saved account country. The United States uses the USD price book and imperial unit defaults.",
  },
  {
    question: "What price is used outside supported countries?",
    answer:
      "Countries without a dedicated local price book use the universal USD price book. This keeps checkout clear while the product expands country-by-country.",
  },
  {
    question: "Can a professional cancel later?",
    answer:
      "Yes. Professional plans can be changed or cancelled from the dashboard. Existing client data and plan history remain preserved.",
  },
];

export default function EnglishPricingPage() {
  const analytics = { market: "US", route: "/en/pricing", intent: "pricing" };
  const pro = resolveSubscriptionPrice({
    audience: "doctor",
    tier: "pro",
    period: "monthly",
    country: "US",
  });
  const master = resolveSubscriptionPrice({
    audience: "doctor",
    tier: "master",
    period: "monthly",
    country: "US",
  });
  const proYearly = resolveSubscriptionPrice({
    audience: "doctor",
    tier: "pro",
    period: "yearly",
    country: "US",
  });
  const masterYearly = resolveSubscriptionPrice({
    audience: "doctor",
    tier: "master",
    period: "yearly",
    country: "US",
  });

  return (
    <div data-design="2.0" className="min-h-screen bg-app-bg text-text-primary font-body antialiased">
      <JsonLd
        data={schemaGraph([
          webPageSchema({
            title: TITLE,
            description: DESCRIPTION,
            url: "/en/pricing",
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
        <section className="px-6 md:px-12 pt-32 pb-12">
          <div className="max-w-4xl mx-auto text-center">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] font-bold rounded-full px-2.5 py-1 bg-brand-primary-soft-15 text-brand-primary border border-brand-primary-soft-30 mb-6">
              US pricing
            </span>
            <h1 className="font-syne text-4xl md:text-6xl font-extrabold tracking-tight leading-[1.05] mb-6">
              Clear USD plans for professionals. Free for patients.
            </h1>
            <p className="text-lg md:text-xl text-[var(--color-muted)] max-w-2xl mx-auto leading-relaxed">
              Apexy adapts pricing to the market. For the United States, professional plans are shown in USD and the app defaults to English and imperial units.
            </p>
          </div>
        </section>

        <section className="px-6 md:px-12 py-12 md:py-16">
          <div className="max-w-6xl mx-auto grid gap-5 md:grid-cols-3">
            <PlanCard
              name="Patient"
              price="$0"
              period="forever"
              description="A free daily app for plans, workouts, food logging, check-ins, and appointments."
              cta={{ label: "Create account", href: "/login" }}
              analytics={analytics}
              features={[
                "Free patient profile",
                "Nutrition and workout plan access",
                "Meal logging and check-ins",
                "Progress tracking",
                "Marketplace of professionals",
              ]}
            />
            <PlanCard
              name="Pro"
              price={formatSubscriptionPrice(pro, "en-US")}
              yearly={formatSubscriptionPrice(proYearly, "en-US")}
              period="per month"
              description="For professionals who want client management, content, AI assistance, and marketplace presence."
              cta={{ label: "Start Pro", href: "/signup-pro?plan=pro" }}
              analytics={analytics}
              highlight
              features={[
                "Unlimited client workspace",
                "Apex AI assistance",
                "Nutrition and training tools",
                "Automated follow-up content",
                "Public marketplace profile",
              ]}
            />
            <PlanCard
              name="Master"
              price={formatSubscriptionPrice(master, "en-US")}
              yearly={formatSubscriptionPrice(masterYearly, "en-US")}
              period="per month"
              description="For higher-volume professionals who want premium growth tools and reduced marketplace commission."
              cta={{ label: "Start Master", href: "/signup-pro?plan=master" }}
              analytics={analytics}
              features={[
                "Everything in Pro",
                "Reduced marketplace commission",
                "Premium profile positioning",
                "Advanced Apex analytics",
                "Priority growth support",
              ]}
            />
          </div>
        </section>

        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-4xl mx-auto grid gap-5 md:grid-cols-2">
            <InfoBox
              title="Brazil stays local"
              body="Brazilian visitors still see Portuguese copy, BRL pricing, metric units, and the PIX-first commercial flow through /precos."
            />
            <InfoBox
              title="Global fallback"
              body="When a country does not have a local book yet, Apexy falls back to USD while preserving supported language and unit preferences."
            />
          </div>
        </section>

        <section className="px-6 md:px-12 py-20 md:py-32 border-t border-[var(--color-border)] text-center">
          <div className="max-w-3xl mx-auto">
            <h2 className="font-syne text-3xl md:text-5xl font-extrabold tracking-tight mb-8 leading-tight">
              Start with the market that matches your audience.
            </h2>
            <div className="flex flex-wrap gap-3 justify-center">
              <MarketTrackedLink
                href="/signup-pro"
                analytics={{
                  ...analytics,
                  placement: "closing_professional",
                  label: "I am a professional",
                }}
                className="inline-flex items-center px-7 py-3.5 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold hover:opacity-90 transition"
              >
                I am a professional
              </MarketTrackedLink>
              <MarketTrackedLink
                href="/login"
                analytics={{
                  ...analytics,
                  placement: "closing_patient",
                  label: "I am a patient",
                }}
                className="inline-flex items-center px-6 py-3.5 rounded-full border border-[var(--color-border)] text-[var(--color-text)] hover:border-brand-primary-soft-30 transition"
              >
                I am a patient
              </MarketTrackedLink>
            </div>
          </div>
        </section>
      </main>

      <MarketFooter links={FOOTER_LINKS} legal={`© ${new Date().getFullYear()} Apexy Performance.`} />
    </div>
  );
}

function PlanCard({
  name,
  price,
  yearly,
  period,
  description,
  features,
  cta,
  analytics,
  highlight,
}: {
  name: string;
  price: string;
  yearly?: string;
  period: string;
  description: string;
  features: string[];
  cta: { label: string; href: string };
  analytics: { market: string; route: string; intent: string };
  highlight?: boolean;
}) {
  return (
    <article
      className={`rounded-2xl border p-7 flex flex-col ${
        highlight
          ? "border-brand-primary bg-brand-primary-soft-10"
          : "border-[var(--color-border)] bg-[var(--color-bg2)]"
      }`}
    >
      {highlight && (
        <span className="inline-block px-2.5 py-1 rounded-full bg-brand-primary text-[var(--color-on-primary)] text-[10px] font-mono uppercase tracking-wider font-bold mb-4 self-start">
          Popular
        </span>
      )}
      <h2 className="font-syne text-2xl font-extrabold mb-1">{name}</h2>
      <div className="mb-4">
        <span className="font-syne text-5xl font-extrabold text-brand-primary">{price}</span>
        <span className="text-sm text-[var(--color-muted)] ml-2 align-baseline">{period}</span>
        {yearly && (
          <p className="text-xs text-[var(--color-muted)] mt-2">
            Annual option: {yearly}
          </p>
        )}
      </div>
      <p className="text-sm text-[var(--color-muted)] mb-6 leading-relaxed">{description}</p>
      <ul className="space-y-2.5 mb-6 flex-1">
        {features.map((feature) => (
          <li key={feature} className="flex items-start gap-2 text-sm">
            <span className="text-brand-primary shrink-0 mt-0.5">+</span>
            <span className="leading-snug">{feature}</span>
          </li>
        ))}
      </ul>
      <MarketTrackedLink
        href={cta.href}
        analytics={{
          ...analytics,
          placement: `pricing_plan_${name.toLowerCase()}`,
          label: cta.label,
        }}
        className={`text-center py-3 rounded-full font-semibold text-sm transition ${
          highlight
            ? "bg-brand-primary text-[var(--color-on-primary)] hover:opacity-90"
            : "border border-[var(--color-border)] hover:border-brand-primary-soft-30"
        }`}
      >
        {cta.label}
      </MarketTrackedLink>
    </article>
  );
}

function InfoBox({ title, body }: { title: string; body: string }) {
  return (
    <article className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-6">
      <h2 className="font-syne text-xl font-extrabold mb-3">{title}</h2>
      <p className="text-sm text-[var(--color-muted)] leading-relaxed">{body}</p>
    </article>
  );
}
