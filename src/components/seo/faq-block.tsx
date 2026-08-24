/**
 * Bloco de FAQ visivel + JSON-LD FAQPage automatico.
 *
 * Server Component — sem state. Pra colapsar/expandir use `<details>`
 * nativo (acessivel + funciona sem JS, ideal pra SEO).
 *
 * Sempre que adicionar uma FAQ visivel na pagina, USE ESTE COMPONENTE
 * (nao reimplemente) — assim garante o schema.org sincronizado com o
 * conteudo.
 */

import { JsonLd } from "./json-ld";
import { faqSchema } from "@/lib/seo/json-ld";

export type FaqItem = {
  question: string;
  answer: string;
};

type Props = {
  title?: string;
  subtitle?: string;
  items: FaqItem[];
  /** Quando true, gera JSON-LD apenas (sem renderizar UI). Util quando a FAQ ja existe em outro componente. */
  jsonLdOnly?: boolean;
};

export function FaqBlock({ title = "Perguntas frequentes", subtitle, items, jsonLdOnly }: Props) {
  if (items.length === 0) return null;

  return (
    <>
      <JsonLd data={faqSchema(items)} />
      {jsonLdOnly ? null : (
        <section className="py-16 md:py-24 px-6 md:px-12 border-t border-[var(--color-border)]">
          <div className="max-w-3xl mx-auto">
            <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-3">
              {title}
            </h2>
            {subtitle && <p className="text-[var(--color-muted)] mb-10">{subtitle}</p>}
            <div className="space-y-3">
              {items.map((item, i) => (
                <details
                  key={i}
                  className="group rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] overflow-hidden transition-colors hover:border-brand-primary-soft-30"
                >
                  <summary className="cursor-pointer list-none px-5 py-4 flex items-center justify-between gap-4">
                    <h3 className="font-semibold text-base md:text-lg">{item.question}</h3>
                    <span
                      aria-hidden
                      className="shrink-0 size-7 rounded-full bg-brand-primary-soft-15 text-brand-primary inline-flex items-center justify-center text-sm font-bold transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <div className="px-5 pb-5 text-[var(--color-muted)] text-sm md:text-base leading-relaxed whitespace-pre-line">
                    {item.answer}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
