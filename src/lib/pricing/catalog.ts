import { FX_FROM_BRL } from '@/lib/currency/rates';
import { normalizeCountry } from '@/lib/geo/country';

export type PricingAudience = 'patient' | 'doctor';
export type PaidTier = 'pro' | 'master';
export type BillingPeriod = 'monthly' | 'yearly';
export type CurrencyCode = 'BRL' | 'USD' | 'EUR' | 'MXN' | 'ARS' | 'COP' | 'CLP' | 'CNY';

type TierPrice = Record<BillingPeriod, number>;
type AudienceBook = Record<PaidTier, TierPrice>;
type RegionalBook = {
  currency: CurrencyCode;
  patient: AudienceBook;
  doctor: AudienceBook;
};

export interface ResolvedSubscriptionPrice {
  audience: PricingAudience;
  tier: PaidTier;
  period: BillingPeriod;
  requestedCountry: string | null;
  pricingCountry: string;
  currency: CurrencyCode;
  amountCents: number;
  checkoutCurrency: 'BRL';
  checkoutAmountCents: number;
  usesUsdFallback: boolean;
}

const br = (amount: number) => amount * 100;
const cents = (amount: number) => amount * 100;

export const REGIONAL_PRICE_BOOK: Record<string, RegionalBook> = {
  BR: {
    currency: 'BRL',
    patient: {
      pro: { monthly: br(149), yearly: br(1490) },
      master: { monthly: br(299), yearly: br(2990) },
    },
    doctor: {
      pro: { monthly: br(79), yearly: br(790) },
      master: { monthly: br(199), yearly: br(1990) },
    },
  },
  US: {
    currency: 'USD',
    patient: {
      pro: { monthly: cents(29), yearly: cents(290) },
      master: { monthly: cents(59), yearly: cents(590) },
    },
    doctor: {
      pro: { monthly: cents(15), yearly: cents(150) },
      master: { monthly: cents(39), yearly: cents(390) },
    },
  },
  MX: {
    currency: 'MXN',
    patient: {
      pro: { monthly: cents(549), yearly: cents(5490) },
      master: { monthly: cents(1099), yearly: cents(10990) },
    },
    doctor: {
      pro: { monthly: cents(290), yearly: cents(2900) },
      master: { monthly: cents(699), yearly: cents(6990) },
    },
  },
  AR: {
    currency: 'ARS',
    patient: {
      pro: { monthly: cents(27900), yearly: cents(279000) },
      master: { monthly: cents(55900), yearly: cents(559000) },
    },
    doctor: {
      pro: { monthly: cents(14900), yearly: cents(149000) },
      master: { monthly: cents(36900), yearly: cents(369000) },
    },
  },
  CO: {
    currency: 'COP',
    patient: {
      pro: { monthly: cents(107000), yearly: cents(1070000) },
      master: { monthly: cents(215000), yearly: cents(2150000) },
    },
    doctor: {
      pro: { monthly: cents(57000), yearly: cents(570000) },
      master: { monthly: cents(143000), yearly: cents(1430000) },
    },
  },
  CL: {
    currency: 'CLP',
    patient: {
      pro: { monthly: cents(25000), yearly: cents(250000) },
      master: { monthly: cents(50000), yearly: cents(500000) },
    },
    doctor: {
      pro: { monthly: cents(13000), yearly: cents(130000) },
      master: { monthly: cents(33000), yearly: cents(330000) },
    },
  },
  ES: {
    currency: 'EUR',
    patient: {
      pro: { monthly: cents(27), yearly: cents(270) },
      master: { monthly: cents(55), yearly: cents(550) },
    },
    doctor: {
      pro: { monthly: cents(14), yearly: cents(140) },
      master: { monthly: cents(35), yearly: cents(350) },
    },
  },
  FR: {
    currency: 'EUR',
    patient: {
      pro: { monthly: cents(27), yearly: cents(270) },
      master: { monthly: cents(55), yearly: cents(550) },
    },
    doctor: {
      pro: { monthly: cents(14), yearly: cents(140) },
      master: { monthly: cents(35), yearly: cents(350) },
    },
  },
  CN: {
    currency: 'CNY',
    patient: {
      pro: { monthly: cents(189), yearly: cents(1890) },
      master: { monthly: cents(379), yearly: cents(3790) },
    },
    doctor: {
      pro: { monthly: cents(99), yearly: cents(990) },
      master: { monthly: cents(259), yearly: cents(2590) },
    },
  },
};

export const UNIVERSAL_PRICING_COUNTRY = 'US';

export function getPricingCountry(country: string | null | undefined): string {
  const normalized = normalizeCountry(country);
  if (normalized && REGIONAL_PRICE_BOOK[normalized]) return normalized;
  return UNIVERSAL_PRICING_COUNTRY;
}

function toBrlCheckoutCents(amountCents: number, currency: CurrencyCode): number {
  if (currency === 'BRL') return amountCents;
  const rate = FX_FROM_BRL[currency];
  if (!rate) return REGIONAL_PRICE_BOOK.BR.patient.pro.monthly;
  return Math.round(amountCents / rate);
}

export function resolveSubscriptionPrice(args: {
  audience: PricingAudience;
  tier: PaidTier;
  period: BillingPeriod;
  country?: string | null;
}): ResolvedSubscriptionPrice {
  const requestedCountry = normalizeCountry(args.country);
  const pricingCountry = getPricingCountry(requestedCountry);
  const book = REGIONAL_PRICE_BOOK[pricingCountry];
  const amountCents = book[args.audience][args.tier][args.period];

  return {
    audience: args.audience,
    tier: args.tier,
    period: args.period,
    requestedCountry,
    pricingCountry,
    currency: book.currency,
    amountCents,
    checkoutCurrency: 'BRL',
    checkoutAmountCents: toBrlCheckoutCents(amountCents, book.currency),
    usesUsdFallback: pricingCountry === UNIVERSAL_PRICING_COUNTRY && requestedCountry !== UNIVERSAL_PRICING_COUNTRY,
  };
}

export function formatMoney(
  amountCents: number,
  currency: CurrencyCode,
  locale: string,
  options: { maximumFractionDigits?: number } = {},
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: options.maximumFractionDigits ?? 0,
  }).format(amountCents / 100);
}

export function formatSubscriptionPrice(price: ResolvedSubscriptionPrice, locale: string): string {
  return formatMoney(price.amountCents, price.currency, locale);
}

export function formatCheckoutPrice(price: ResolvedSubscriptionPrice, locale = 'pt-BR'): string {
  return formatMoney(price.checkoutAmountCents, price.checkoutCurrency, locale, {
    maximumFractionDigits: 2,
  });
}

export function getPlanCheckoutAmount(args: {
  audience: PricingAudience;
  tier: PaidTier;
  period: BillingPeriod;
  country?: string | null;
}): number {
  return resolveSubscriptionPrice(args).checkoutAmountCents / 100;
}
