import Link from 'next/link';
import { Check, Star, Clock } from 'lucide-react';
import type { DoctorPlan } from '@/lib/marketplace/plans';

interface Props {
  plans: DoctorPlan[];
  bookingHref: string;  // ex: /nutricionistas/{slug}/agendar/...
}

function formatBrl(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function PlansSection({ plans, bookingHref }: Props) {
  if (plans.length === 0) return null;

  return (
    <section className="my-8" aria-labelledby="plans-heading">
      <h2 id="plans-heading" className="font-syne text-xl font-bold mb-4">Planos e pacotes</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {plans.map((p) => (
          <article
            key={p.id}
            className={`apex-card p-4 flex flex-col gap-3 ${p.is_featured ? 'border-brand-primary' : ''}`}
          >
            {p.is_featured && (
              <span className="inline-flex items-center gap-1 self-start text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-primary text-bg-app font-bold">
                <Star size={9} /> Mais escolhido
              </span>
            )}
            <h3 className="font-semibold text-text-primary">{p.title}</h3>
            {p.description && (
              <p className="text-xs text-text-muted leading-relaxed">{p.description}</p>
            )}
            <div className="flex items-baseline gap-1">
              <span className="font-syne text-2xl font-extrabold text-text-primary">
                {formatBrl(p.price_brl_cents)}
              </span>
              {p.duration_min && (
                <span className="text-[11px] text-text-muted inline-flex items-center gap-0.5 ml-2">
                  <Clock size={10} /> {p.duration_min} min
                </span>
              )}
            </div>
            <Link
              href={bookingHref}
              className="mt-auto text-sm py-2 rounded-full bg-brand-primary text-bg-app font-medium text-center inline-flex items-center justify-center gap-1"
            >
              <Check size={14} /> Escolher este plano
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
