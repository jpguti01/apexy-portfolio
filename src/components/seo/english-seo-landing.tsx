import type { ReactNode } from "react";
import type { FaqItem } from "./faq-block";
import { FaqBlock } from "./faq-block";
import { JsonLd } from "./json-ld";
import { MarketFooter, MarketHeader, type MarketNavLink } from "./market-page-shell";
import { MarketTrackedLink } from "./market-tracked-link";
import { breadcrumbsSchema, schemaGraph, webPageSchema } from "@/lib/seo/json-ld";

export type EnglishSeoBenefit = {
  label?: string;
  title: string;
  body: string;
};

export type EnglishSeoStep = {
  number: number;
  title: string;
  body: string;
};

export type EnglishSeoComparisonItem = {
  label: string;
  title: string;
  body: string;
  points: string[];
};

export type EnglishSeoComparison = {
  title: string;
  subtitle?: string;
  items: EnglishSeoComparisonItem[];
  cta?: { label: string; href: string };
};

export type EnglishSeoLandingProps = {
  url: string;
  title: string;
  description: string;
  breadcrumbName: string;
  eyebrow: string;
  h1: string;
  h1Highlight?: string;
  subheadline: string;
  primaryCta: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  benefits: EnglishSeoBenefit[];
  steps: EnglishSeoStep[];
  comparison?: EnglishSeoComparison;
  extraSections?: ReactNode;
  socialProof?: { stat: string; label: string }[];
  faq: FaqItem[];
  closingHeadline: string;
  closingBody?: string;
  closingCta: { label: string; href: string };
  analyticsIntent?: string;
};

const NAV_LINKS: MarketNavLink[] = [
  { label: "Marketplace", href: "/nutricionistas" },
  { label: "Pricing", href: "/en/pricing" },
  { label: "Brazil", href: "/" },
];

const FOOTER_LINKS: MarketNavLink[] = [
  { label: "Home", href: "/en" },
  { label: "Pricing", href: "/en/pricing" },
  { label: "Nutrition coaching app", href: "/en/nutrition-coaching-app" },
  { label: "Fitness coach software", href: "/en/fitness-coach-software" },
  { label: "Brazil", href: "/" },
  { label: "Privacy", href: "/legal/privacidade" },
  { label: "Terms", href: "/legal/termos" },
];

export function EnglishSeoLanding(props: EnglishSeoLandingProps) {
  const analytics = {
    market: "US",
    route: props.url,
    intent: props.analyticsIntent ?? props.breadcrumbName,
  };

  return (
    <div data-design="2.0" className="min-h-screen bg-app-bg text-text-primary font-body antialiased">
      <JsonLd
        data={schemaGraph([
          webPageSchema({
            title: props.title,
            description: props.description,
            url: props.url,
            language: "en-US",
          }),
          breadcrumbsSchema([
            { name: "Home", url: "/en" },
            { name: props.breadcrumbName, url: props.url },
          ]),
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
        <section className="px-6 md:px-12 pt-32 pb-20 md:pb-28">
          <div className="max-w-4xl">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] font-bold rounded-full px-2.5 py-1 bg-brand-primary-soft-15 text-brand-primary border border-brand-primary-soft-30 mb-6">
              {props.eyebrow}
            </span>
            <h1 className="font-syne text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.05] mb-6">
              {props.h1}
              {props.h1Highlight && (
                <>
                  {" "}
                  <span className="text-brand-primary">{props.h1Highlight}</span>
                </>
              )}
            </h1>
            <p className="text-lg md:text-xl text-[var(--color-muted)] max-w-2xl mb-10 leading-relaxed">
              {props.subheadline}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <MarketTrackedLink
                href={props.primaryCta.href}
                analytics={{
                  ...analytics,
                  placement: "hero_primary",
                  label: props.primaryCta.label,
                }}
                className="inline-flex items-center px-7 py-3.5 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold text-base hover:opacity-90 transition"
              >
                {props.primaryCta.label}
              </MarketTrackedLink>
              {props.secondaryCta && (
                <MarketTrackedLink
                  href={props.secondaryCta.href}
                  analytics={{
                    ...analytics,
                    placement: "hero_secondary",
                    label: props.secondaryCta.label,
                  }}
                  className="inline-flex items-center px-6 py-3.5 rounded-full border border-[var(--color-border)] text-[var(--color-text)] hover:border-brand-primary-soft-30 transition"
                >
                  {props.secondaryCta.label}
                </MarketTrackedLink>
              )}
            </div>
          </div>
        </section>

        {props.comparison && (
          <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
            <div className="max-w-6xl mx-auto">
              <div className="mb-12 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div className="max-w-2xl">
                  <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight">
                    {props.comparison.title}
                  </h2>
                  {props.comparison.subtitle && (
                    <p className="mt-3 text-sm md:text-base text-[var(--color-muted)] leading-relaxed">
                      {props.comparison.subtitle}
                    </p>
                  )}
                </div>
                {props.comparison.cta && (
                  <MarketTrackedLink
                    href={props.comparison.cta.href}
                    analytics={{
                      ...analytics,
                      placement: "comparison_cta",
                      label: props.comparison.cta.label,
                    }}
                    className="inline-flex w-fit items-center px-5 py-3 rounded-full border border-[var(--color-border)] text-sm font-semibold text-[var(--color-text)] hover:border-brand-primary-soft-30 transition"
                  >
                    {props.comparison.cta.label}
                  </MarketTrackedLink>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {props.comparison.items.map((item) => (
                  <article
                    key={item.title}
                    className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-6"
                  >
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-brand-primary font-bold mb-4">
                      {item.label}
                    </p>
                    <h3 className="font-syne text-xl font-extrabold mb-3">{item.title}</h3>
                    <p className="text-sm text-[var(--color-muted)] leading-relaxed mb-5">
                      {item.body}
                    </p>
                    <ul className="space-y-2.5">
                      {item.points.map((point) => (
                        <li key={point} className="flex gap-2 text-sm leading-snug text-[var(--color-text)]">
                          <span className="mt-0.5 text-brand-primary">+</span>
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {props.extraSections}

        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-6xl mx-auto">
            <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-12 max-w-2xl">
              Why Apexy
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {props.benefits.map((benefit) => (
                <article
                  key={benefit.title}
                  className="p-6 rounded-2xl bg-[var(--color-bg2)] border border-[var(--color-border)] hover:border-brand-primary-soft-30 transition-colors"
                >
                  {benefit.label && (
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-brand-primary font-bold mb-4">
                      {benefit.label}
                    </p>
                  )}
                  <h3 className="font-syne text-lg font-bold mb-2">{benefit.title}</h3>
                  <p className="text-sm text-[var(--color-muted)] leading-relaxed">{benefit.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-6xl mx-auto">
            <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-12 max-w-2xl">
              How it works
            </h2>
            <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {props.steps.map((step) => (
                <li key={step.number} className="relative pl-14">
                  <span className="absolute left-0 top-0 size-11 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-syne text-lg font-extrabold inline-flex items-center justify-center">
                    {step.number}
                  </span>
                  <h3 className="font-syne text-lg font-bold mb-2">{step.title}</h3>
                  <p className="text-sm text-[var(--color-muted)] leading-relaxed">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {props.socialProof && props.socialProof.length > 0 && (
          <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
            <div className="max-w-6xl mx-auto">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center md:text-left">
                {props.socialProof.map((item) => (
                  <div key={item.label}>
                    <p className="font-syne text-4xl md:text-5xl font-extrabold text-brand-primary mb-1">
                      {item.stat}
                    </p>
                    <p className="text-sm text-[var(--color-muted)]">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        <FaqBlock
          title="Frequently asked questions"
          subtitle="Plain answers before you start."
          items={props.faq}
        />

        <section className="px-6 md:px-12 py-20 md:py-32 border-t border-[var(--color-border)] text-center">
          <div className="max-w-3xl mx-auto">
            <h2 className="font-syne text-3xl md:text-5xl font-extrabold tracking-tight mb-6 leading-tight">
              {props.closingHeadline}
            </h2>
            {props.closingBody && (
              <p className="text-[var(--color-muted)] mb-8 leading-relaxed">
                {props.closingBody}
              </p>
            )}
            <MarketTrackedLink
              href={props.closingCta.href}
              analytics={{
                ...analytics,
                placement: "closing_cta",
                label: props.closingCta.label,
              }}
              className="inline-flex items-center px-8 py-4 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold text-lg hover:opacity-90 transition"
            >
              {props.closingCta.label}
            </MarketTrackedLink>
          </div>
        </section>
      </main>

      <MarketFooter links={FOOTER_LINKS} legal={`© ${new Date().getFullYear()} Apexy Performance.`} />
    </div>
  );
}
