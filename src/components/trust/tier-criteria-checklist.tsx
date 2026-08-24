import Link from 'next/link';
import { Check, X } from 'lucide-react';
import type { TierSnapshot, Tier } from '@/lib/trust/types';
import { CRITERION_META, TIER_LABEL } from '@/lib/trust/criteria';

interface Props {
  snapshot: TierSnapshot;
  currentTier: Tier;
}

export function TierCriteriaChecklist({ snapshot, currentTier }: Props) {
  const targetTier: Tier =
    currentTier === 'unranked' ? 'bronze'
    : currentTier === 'bronze' ? 'silver'
    : currentTier === 'silver' ? 'gold'
    : 'gold';

  if (currentTier === 'gold') {
    return (
      <p className="text-sm text-text-muted">
        Você atingiu o nível mais alto. Mantenha os critérios para permanecer Ouro.
      </p>
    );
  }

  const checks = snapshot[targetTier].checks;
  const total = Object.keys(checks).length;
  const passed = Object.values(checks).filter(Boolean).length;
  const missing = total - passed;

  return (
    <div className="space-y-3">
      <h3 className="font-syne text-base font-semibold">
        Próximo objetivo: {TIER_LABEL[targetTier]}
      </h3>
      <ul className="space-y-2">
        {Object.entries(checks).map(([key, ok]) => {
          const meta = CRITERION_META[key as keyof typeof CRITERION_META];
          return (
            <li key={key} className="flex items-start gap-2 text-sm">
              <span
                className={`mt-0.5 inline-flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full ${
                  ok ? 'bg-green-500/20 text-green-500' : 'bg-red-500/15 text-red-400'
                }`}
                aria-label={ok ? 'Cumprido' : 'Faltando'}
              >
                {ok ? <Check size={10} /> : <X size={10} />}
              </span>
              <span className="flex-1">
                <span className={ok ? 'text-text-primary' : 'text-text-muted'}>
                  {meta?.label ?? key}
                </span>
                {!ok && meta?.cta && (
                  <Link
                    href={meta.cta.href}
                    className="ml-2 text-brand-primary text-xs hover:underline"
                  >
                    ↗ {meta.cta.text}
                  </Link>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-text-faint">
        {missing === 0
          ? 'Todos os critérios cumpridos. O próximo recálculo (diário) vai promover você.'
          : `Faltam ${missing} critério${missing > 1 ? 's' : ''} para ${TIER_LABEL[targetTier]}.`}
      </p>
    </div>
  );
}
