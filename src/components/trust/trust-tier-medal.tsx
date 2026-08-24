import { TrustTierBadge } from './trust-tier-badge';
import type { Tier } from '@/lib/trust/types';

interface Props {
  tier: Tier;
  size?: 'xs' | 'sm' | 'md';
}

/** Alias semântico — apenas o ícone, sem label. Usado em topbar/sidebar. */
export function TrustTierMedal({ tier, size = 'sm' }: Props) {
  return <TrustTierBadge tier={tier} size={size} iconOnly />;
}
