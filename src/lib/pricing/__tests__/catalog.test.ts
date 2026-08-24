import { describe, expect, it } from 'vitest';
import {
  formatCheckoutPrice,
  formatSubscriptionPrice,
  resolveSubscriptionPrice,
} from '../catalog';

describe('regional subscription pricing', () => {
  it('keeps Brazil in BRL with the existing checkout amount', () => {
    const price = resolveSubscriptionPrice({
      audience: 'patient',
      tier: 'pro',
      period: 'monthly',
      country: 'BR',
    });

    expect(price.currency).toBe('BRL');
    expect(price.amountCents).toBe(14900);
    expect(price.checkoutAmountCents).toBe(14900);
  });

  it('uses the universal USD book for unsupported countries', () => {
    const price = resolveSubscriptionPrice({
      audience: 'doctor',
      tier: 'master',
      period: 'monthly',
      country: 'GB',
    });

    expect(price.pricingCountry).toBe('US');
    expect(price.currency).toBe('USD');
    expect(price.amountCents).toBe(3900);
    expect(price.usesUsdFallback).toBe(true);
  });

  it('keeps different yearly prices for patient and doctor master', () => {
    const patient = resolveSubscriptionPrice({
      audience: 'patient',
      tier: 'master',
      period: 'yearly',
      country: 'BR',
    });
    const doctor = resolveSubscriptionPrice({
      audience: 'doctor',
      tier: 'master',
      period: 'yearly',
      country: 'BR',
    });

    expect(patient.amountCents).toBe(299000);
    expect(doctor.amountCents).toBe(199000);
  });

  it('formats local price and Brazil checkout fallback', () => {
    const price = resolveSubscriptionPrice({
      audience: 'patient',
      tier: 'pro',
      period: 'monthly',
      country: 'US',
    });

    expect(formatSubscriptionPrice(price, 'en')).toBe('$29');
    expect(formatCheckoutPrice(price)).toContain('R$');
    expect(price.checkoutAmountCents).toBeGreaterThan(7900);
  });
});
