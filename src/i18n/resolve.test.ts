import { describe, expect, it } from 'vitest';
import { resolveLocalePreference } from './resolve';

describe('resolveLocalePreference', () => {
  it('uses route locale first and persists it as route preference', () => {
    expect(
      resolveLocalePreference({
        routeLocale: 'en',
        cookieLocale: 'pt-BR',
        cookieSource: 'manual',
        country: 'BR',
      }),
    ).toEqual({ locale: 'en', source: 'route', persist: true });
  });

  it('uses forced static locale without changing cookies', () => {
    expect(
      resolveLocalePreference({
        forcedLocale: 'pt-BR',
        cookieLocale: 'en',
        cookieSource: 'manual',
        country: 'US',
      }),
    ).toEqual({ locale: 'pt-BR', source: 'static', persist: false });
  });

  it('keeps a new manual locale preference', () => {
    expect(
      resolveLocalePreference({
        cookieLocale: 'en',
        cookieSource: 'manual',
        country: 'BR',
      }),
    ).toEqual({ locale: 'en', source: 'manual', persist: false });
  });

  it('corrects a legacy locale cookie from geo-IP', () => {
    expect(
      resolveLocalePreference({
        cookieLocale: 'en',
        cookieSource: undefined,
        country: 'BR',
      }),
    ).toEqual({ locale: 'pt-BR', source: 'auto', persist: true });
  });

  it('falls back to Accept-Language when geo-IP is unavailable', () => {
    expect(
      resolveLocalePreference({
        cookieLocale: 'en',
        cookieSource: undefined,
        acceptLanguage: 'pt-BR,pt;q=0.9,en;q=0.8',
      }),
    ).toEqual({ locale: 'pt-BR', source: 'auto', persist: true });
  });

  it('uses German geo-IP defaults for new automatic preference', () => {
    expect(
      resolveLocalePreference({
        cookieLocale: 'en',
        cookieSource: undefined,
        country: 'DE',
      }),
    ).toEqual({ locale: 'de', source: 'auto', persist: true });
  });
});
