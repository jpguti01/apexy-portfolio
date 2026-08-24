/**
 * Template visual compartilhado pelas SEO landing pages (`/nutricionista-online`,
 * `/app-de-dieta`, etc.).
 *
 * Estrutura otimizada pra Google:
 *  - H1 unico no topo
 *  - Hero curto com value prop + CTA primario
 *  - Bullets de beneficios (3-5)
 *  - Secao "Como funciona" (3-4 passos numerados)
 *  - Prova social/credibilidade
 *  - FAQ rich snippet (via FaqBlock)
 *  - CTA final
 *
 * Server Component. Sem JS no client. Carrega rapido — Core Web Vitals
 * sao parte do ranking signal.
 */

import Link from "next/link";
import type { FaqItem } from "./faq-block";
import { FaqBlock } from "./faq-block";
import { JsonLd } from "./json-ld";
import { schemaGraph, breadcrumbsSchema, webPageSchema } from "@/lib/seo/json-ld";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { ApexyIconBadge } from "@/components/brand/apexy-icon-badge";
import {
  BadgeCheck,
  ChartNoAxesColumnIncreasing,
  CircleDollarSign,
  ClipboardList,
  CreditCard,
  Dumbbell,
  Home,
  LineChart,
  ListChecks,
  Mic2,
  Smartphone,
  Target,
  Utensils,
  Video,
  type LucideIcon,
} from "lucide-react";

export type SeoBenefit = {
  icon?: string;
  title: string;
  body: string;
};

export type SeoStep = {
  number: number;
  title: string;
  body: string;
};

export type SeoLandingProps = {
  // SEO
  url: string;
  title: string;
  description: string;
  breadcrumbName: string;

  // Hero
  eyebrow: string;
  h1: string;
  h1Highlight?: string;
  subheadline: string;
  primaryCta: { label: string; href: string };
  secondaryCta?: { label: string; href: string };

  // Sections
  benefits: SeoBenefit[];
  steps: SeoStep[];
  socialProof?: { stat: string; label: string }[];
  faq: FaqItem[];

  // Close
  closingHeadline: string;
  closingCta: { label: string; href: string };
};

const BENEFIT_ICONS: Record<string, LucideIcon> = {
  verified: BadgeCheck,
  voice: Mic2,
  video: Video,
  mobile: Smartphone,
  "meal-plan": ClipboardList,
  tracking: LineChart,
  target: Target,
  money: CircleDollarSign,
  payment: CreditCard,
  workout: Dumbbell,
  home: Home,
  macros: Utensils,
  progress: ChartNoAxesColumnIncreasing,
  checklist: ListChecks,
};

const FALLBACK_BENEFIT_ICONS: LucideIcon[] = [
  Target,
  Smartphone,
  ClipboardList,
  Mic2,
  LineChart,
  BadgeCheck,
];

function getBenefitIcon(iconKey: string | undefined, index: number): LucideIcon {
  if (iconKey && BENEFIT_ICONS[iconKey]) return BENEFIT_ICONS[iconKey];
  return FALLBACK_BENEFIT_ICONS[index % FALLBACK_BENEFIT_ICONS.length];
}

export function SeoLanding(props: SeoLandingProps) {
  return (
    <div data-design="2.0" className="min-h-screen bg-app-bg text-text-primary font-body antialiased">
      <JsonLd
        data={schemaGraph([
          webPageSchema({
            title: props.title,
            description: props.description,
            url: props.url,
          }),
          breadcrumbsSchema([
            { name: "Início", url: "/" },
            { name: props.breadcrumbName, url: props.url },
          ]),
        ])}
      />

      <SiteHeader />

      <main>
        {/* Hero */}
        <section className="px-6 md:px-12 pt-32 pb-20 md:pb-28">
          <div className="max-w-3xl">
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
              <Link
                href={props.primaryCta.href}
                className="inline-flex items-center px-7 py-3.5 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold text-base hover:opacity-90 transition"
              >
                {props.primaryCta.label} →
              </Link>
              {props.secondaryCta && (
                <Link
                  href={props.secondaryCta.href}
                  className="inline-flex items-center px-6 py-3.5 text-[var(--color-muted)] hover:text-[var(--color-text)] transition"
                >
                  {props.secondaryCta.label}
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* Benefícios */}
        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-5xl mx-auto">
            <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-12 max-w-2xl">
              Por que escolher a Apexy
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {props.benefits.map((b, i) => (
                <div
                  key={i}
                  className="p-6 rounded-2xl bg-[var(--color-bg2)] border border-[var(--color-border)] hover:border-brand-primary-soft-30 transition-colors"
                >
                  <ApexyIconBadge
                    icon={getBenefitIcon(b.icon, i)}
                    tone={i % 5 === 4 ? "orange" : i % 5 === 2 ? "purple" : "lime"}
                    size="lg"
                    className="mb-4"
                  />
                  <h3 className="font-syne text-lg font-bold mb-2">{b.title}</h3>
                  <p className="text-sm text-[var(--color-muted)] leading-relaxed">{b.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Como funciona */}
        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-5xl mx-auto">
            <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-12 max-w-2xl">
              Como funciona
            </h2>
            <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {props.steps.map((s) => (
                <li key={s.number} className="relative pl-14">
                  <span className="absolute left-0 top-0 size-11 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-syne text-lg font-extrabold inline-flex items-center justify-center">
                    {s.number}
                  </span>
                  <h3 className="font-syne text-lg font-bold mb-2">{s.title}</h3>
                  <p className="text-sm text-[var(--color-muted)] leading-relaxed">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Prova social */}
        {props.socialProof && props.socialProof.length > 0 && (
          <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
            <div className="max-w-5xl mx-auto">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center md:text-left">
                {props.socialProof.map((s, i) => (
                  <div key={i}>
                    <p className="font-syne text-4xl md:text-5xl font-extrabold text-brand-primary mb-1">
                      {s.stat}
                    </p>
                    <p className="text-sm text-[var(--color-muted)]">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* FAQ */}
        <FaqBlock items={props.faq} />

        {/* CTA final */}
        <section className="px-6 md:px-12 py-20 md:py-32 border-t border-[var(--color-border)] text-center">
          <div className="max-w-3xl mx-auto">
            <h2 className="font-syne text-3xl md:text-5xl font-extrabold tracking-tight mb-8 leading-tight">
              {props.closingHeadline}
            </h2>
            <Link
              href={props.closingCta.href}
              className="inline-flex items-center px-8 py-4 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold text-lg hover:opacity-90 transition"
            >
              {props.closingCta.label} →
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
