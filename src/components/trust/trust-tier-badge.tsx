import { Medal } from 'lucide-react';
import type { Tier } from '@/lib/trust/types';
import { TIER_LABEL, TIER_TAGLINE } from '@/lib/trust/criteria';

type Size = 'xs' | 'sm' | 'md';

interface Props {
  tier: Tier;
  size?: Size;
  /** Se true, mostra apenas o ícone (sem label). Default false. */
  iconOnly?: boolean;
}

const SIZE_MAP: Record<Size, { paddingX: string; paddingY: string; text: string; icon: number }> = {
  xs: { paddingX: 'px-1.5', paddingY: 'py-0.5', text: 'text-[9px]', icon: 9 },
  sm: { paddingX: 'px-2',   paddingY: 'py-0.5', text: 'text-[10px]', icon: 11 },
  md: { paddingX: 'px-2.5', paddingY: 'py-1',   text: 'text-[11px]', icon: 13 },
};

const TIER_CLASSES: Record<Tier, string> = {
  unranked: 'bg-[var(--material-control)] text-text-muted border border-[var(--color-border)]',
  bronze: 'bg-[var(--tier-bronze-soft)] text-[var(--tier-bronze)] border border-[var(--tier-bronze)]/40',
  silver: 'bg-[var(--tier-silver-soft)] text-[var(--tier-silver)] border border-[var(--tier-silver)]/40',
  gold:   'bg-[var(--tier-gold-soft)] text-[var(--tier-gold)] border border-[var(--tier-gold)]/40',
};

export function TrustTierBadge({ tier, size = 'sm', iconOnly = false }: Props) {
  if (tier === 'unranked') return null; // Não mostrar badge para unranked
  const sz = SIZE_MAP[size];
  const tierLabel = TIER_LABEL[tier];
  const tagline = TIER_TAGLINE[tier];

  return (
    <span
      role="img"
      aria-label={`Nível ${tierLabel} — ${tagline}`}
      title={`${tierLabel} — ${tagline}`}
      className={`inline-flex items-center gap-1 rounded-full font-medium ${sz.paddingX} ${sz.paddingY} ${sz.text} ${TIER_CLASSES[tier]}`}
    >
      <Medal size={sz.icon} fill="currentColor" aria-hidden />
      {!iconOnly && <span>{tierLabel}</span>}
    </span>
  );
}
