import { describe, expect, it } from 'vitest';
import { readCountryFromHeaders, defaultsForCountry } from '../country';

describe('readCountryFromHeaders', () => {
  it('lê x-vercel-ip-country', () => {
    const h = new Headers({ 'x-vercel-ip-country': 'MX' });
    expect(readCountryFromHeaders(h)).toBe('MX');
  });
  it('retorna null quando ausente', () => {
    expect(readCountryFromHeaders(new Headers())).toBeNull();
  });
});

describe('defaultsForCountry', () => {
  it('US → en/USD/imperial', () => {
    expect(defaultsForCountry('US')).toEqual({ locale: 'en', currency: 'USD', system: 'imperial' });
  });
  it('MX → es/MXN/metric', () => {
    expect(defaultsForCountry('MX')).toEqual({ locale: 'es', currency: 'MXN', system: 'metric' });
  });
  it('DE → de/EUR/metric', () => {
    expect(defaultsForCountry('DE')).toEqual({ locale: 'de', currency: 'EUR', system: 'metric' });
  });
  it('CH → de/CHF/metric', () => {
    expect(defaultsForCountry('CH')).toEqual({ locale: 'de', currency: 'CHF', system: 'metric' });
  });
  it('país detectado sem mapeamento → fallback global en/USD/metric', () => {
    expect(defaultsForCountry('ZZ')).toEqual({ locale: 'en', currency: 'USD', system: 'metric' });
  });
  it('null → fallback sem geo', () => {
    expect(defaultsForCountry(null)).toEqual({ locale: 'pt-BR', currency: 'BRL', system: 'metric' });
  });
});
