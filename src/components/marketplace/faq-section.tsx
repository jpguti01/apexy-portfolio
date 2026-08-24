'use client';
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { DoctorFaq } from '@/lib/marketplace/faqs';

interface Props {
  faqs: DoctorFaq[];
}

export function FaqSection({ faqs }: Props) {
  const [openId, setOpenId] = useState<string | null>(null);

  if (faqs.length === 0) return null;

  return (
    <section className="my-8" aria-labelledby="faq-heading">
      <h2 id="faq-heading" className="font-syne text-xl font-bold mb-4">Perguntas frequentes</h2>
      <div className="space-y-2">
        {faqs.map((faq) => {
          const isOpen = openId === faq.id;
          return (
            <div key={faq.id} className="apex-card overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : faq.id)}
                aria-expanded={isOpen}
                className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--material-control)] transition-colors"
              >
                <span className="text-sm font-medium text-text-primary">{faq.question}</span>
                <ChevronDown
                  size={16}
                  className={`text-text-muted flex-shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {isOpen && (
                <div className="px-4 pb-4">
                  <p className="text-sm text-text-muted whitespace-pre-line leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
