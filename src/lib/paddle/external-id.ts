import type { BillingPeriod, PaidTier, PricingAudience } from '@/lib/pricing/catalog';

export interface PaddleCheckoutReference {
  audience: PricingAudience;
  tier: PaidTier;
  ownerId: string;
}

export function formatPaddleCheckoutExternalId(args: PaddleCheckoutReference): string {
  return `paddle_${args.audience}_${args.tier}_${args.ownerId}_${Date.now()}`;
}

export function parsePaddleCheckoutExternalId(value: string | null | undefined): PaddleCheckoutReference | null {
  if (!value) return null;
  const match = value.match(/^paddle_(patient|doctor)_(pro|master)_([0-9a-f-]{36})_\d+$/);
  if (!match) return null;
  return {
    audience: match[1] as PricingAudience,
    tier: match[2] as PaidTier,
    ownerId: match[3],
  };
}

export function periodToDays(period: BillingPeriod): number {
  return period === 'yearly' ? 365 : 30;
}
