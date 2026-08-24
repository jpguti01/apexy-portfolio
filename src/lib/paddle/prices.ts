import type { BillingPeriod, PaidTier, PricingAudience } from '@/lib/pricing/catalog';

type PaddlePriceEnvKey =
  | 'PADDLE_PRICE_PATIENT_PRO_MONTHLY'
  | 'PADDLE_PRICE_PATIENT_PRO_YEARLY'
  | 'PADDLE_PRICE_PATIENT_MASTER_MONTHLY'
  | 'PADDLE_PRICE_PATIENT_MASTER_YEARLY'
  | 'PADDLE_PRICE_DOCTOR_PRO_MONTHLY'
  | 'PADDLE_PRICE_DOCTOR_PRO_YEARLY'
  | 'PADDLE_PRICE_DOCTOR_MASTER_MONTHLY'
  | 'PADDLE_PRICE_DOCTOR_MASTER_YEARLY';

const PRICE_ENV_KEYS: Record<PricingAudience, Record<PaidTier, Record<BillingPeriod, PaddlePriceEnvKey>>> = {
  patient: {
    pro: {
      monthly: 'PADDLE_PRICE_PATIENT_PRO_MONTHLY',
      yearly: 'PADDLE_PRICE_PATIENT_PRO_YEARLY',
    },
    master: {
      monthly: 'PADDLE_PRICE_PATIENT_MASTER_MONTHLY',
      yearly: 'PADDLE_PRICE_PATIENT_MASTER_YEARLY',
    },
  },
  doctor: {
    pro: {
      monthly: 'PADDLE_PRICE_DOCTOR_PRO_MONTHLY',
      yearly: 'PADDLE_PRICE_DOCTOR_PRO_YEARLY',
    },
    master: {
      monthly: 'PADDLE_PRICE_DOCTOR_MASTER_MONTHLY',
      yearly: 'PADDLE_PRICE_DOCTOR_MASTER_YEARLY',
    },
  },
};

export function getPaddlePriceId(args: {
  audience: PricingAudience;
  tier: PaidTier;
  period: BillingPeriod;
}): string | null {
  const envKey = PRICE_ENV_KEYS[args.audience][args.tier][args.period];
  return process.env[envKey]?.trim() || null;
}

export function getPaddlePriceEnvKey(args: {
  audience: PricingAudience;
  tier: PaidTier;
  period: BillingPeriod;
}): PaddlePriceEnvKey {
  return PRICE_ENV_KEYS[args.audience][args.tier][args.period];
}
