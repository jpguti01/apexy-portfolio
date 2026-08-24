import { Lightbulb, TrendingUp, AlertTriangle, Zap } from 'lucide-react';

export interface CFOInsight {
  /** Visual tone (icon + text color). */
  tone: 'positive' | 'warning' | 'neutral' | 'tip';
  text: string;
}

interface Props {
  insights: CFOInsight[];
}

const TONE_ICON = {
  positive: TrendingUp,
  warning: AlertTriangle,
  neutral: Zap,
  tip: Lightbulb,
} as const;

const TONE_COLOR = {
  positive: 'text-brand-primary',
  warning: 'text-[var(--brand-orange)]',
  neutral: 'text-[var(--brand-teal)]',
  tip: 'text-[#FBBF24]',
} as const;

export function CFOInsights({ insights }: Props) {
  return (
    <section className="bg-surface rounded-card border border-[var(--color-border)] p-5">
      <div className="flex items-center gap-1.5 mb-4">
        <span className="text-text-muted">—</span>
        <p className="label-uppercase font-syne text-[10px] font-bold tracking-[0.14em] text-text-muted">
          Insights CFO
        </p>
        <span className="ml-auto text-[8.5px] font-syne font-bold tracking-[0.08em] uppercase rounded-full px-1.5 py-0.5 leading-none bg-brand-primary-soft-15 text-brand-primary">
          IA
        </span>
      </div>

      {insights.length === 0 ? (
        <p className="text-xs text-text-muted/60 italic">
          Mais alguns meses de dados pra começar a gerar insights úteis.
        </p>
      ) : (
        <ul className="space-y-3">
          {insights.map((insight, i) => {
            const Icon = TONE_ICON[insight.tone];
            return (
              <li key={i} className="flex items-start gap-2.5">
                <Icon size={13} className={`${TONE_COLOR[insight.tone]} flex-shrink-0 mt-0.5`} />
                <p className="text-xs text-text-primary leading-relaxed">{insight.text}</p>
              </li>
            );
          })}
        </ul>
      )}

      <p className="text-[10px] text-text-muted/60 italic mt-4 leading-relaxed">
        Análise gerada a partir dos dados do mês corrente. Recomendações ficam mais precisas conforme o histórico cresce.
      </p>
    </section>
  );
}
