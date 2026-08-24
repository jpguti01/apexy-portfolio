import { describe, expect, it } from 'vitest';
import {
  isValidLocale,
  detectFromAcceptLanguage,
  detectLocaleFromPathname,
  SUPPORTED_LOCALES,
  DEFAULT_LOCALE,
  LOCALE_LABELS,
  LOCALE_SOURCE_COOKIE,
  isValidLocaleSource,
} from './config';

describe('isValidLocale', () => {
  it('accepts pt-BR', () => expect(isValidLocale('pt-BR')).toBe(true));
  it('accepts en', () => expect(isValidLocale('en')).toBe(true));
  it('accepts es', () => expect(isValidLocale('es')).toBe(true));
  it('accepts fr', () => expect(isValidLocale('fr')).toBe(true));
  it('accepts de', () => expect(isValidLocale('de')).toBe(true));
  it('accepts zh-CN', () => expect(isValidLocale('zh-CN')).toBe(true));
  it('rejects null', () => expect(isValidLocale(null)).toBe(false));
});

describe('detectFromAcceptLanguage', () => {
  it('pt for "pt-BR;q=0.9"', () => expect(detectFromAcceptLanguage('pt-BR;q=0.9,en;q=0.8')).toBe('pt-BR'));
  it('en for "en-US"', () => expect(detectFromAcceptLanguage('en-US,en;q=0.9')).toBe('en'));
  it('es for "es-MX"', () => expect(detectFromAcceptLanguage('es-MX,es;q=0.9')).toBe('es'));
  it('fr for "fr-FR"', () => expect(detectFromAcceptLanguage('fr-FR,fr;q=0.9')).toBe('fr'));
  it('de for "de-DE"', () => expect(detectFromAcceptLanguage('de-DE,de;q=0.9')).toBe('de'));
  it('zh-CN for "zh-CN"', () => expect(detectFromAcceptLanguage('zh-CN,zh;q=0.9')).toBe('zh-CN'));
  it('zh-CN for bare "zh"', () => expect(detectFromAcceptLanguage('zh')).toBe('zh-CN'));
  it('default for null', () => expect(detectFromAcceptLanguage(null)).toBe(DEFAULT_LOCALE));
  it('default for unsupported it', () => expect(detectFromAcceptLanguage('it-IT,it;q=0.9')).toBe(DEFAULT_LOCALE));
  it('honors quality values instead of blindly trusting header order', () => {
    expect(detectFromAcceptLanguage('it-IT;q=1,en-US;q=0.9,de-DE;q=0.8')).toBe('en');
    expect(detectFromAcceptLanguage('fr-FR;q=0.4,de-DE;q=0.9')).toBe('de');
  });
});

describe('detectLocaleFromPathname', () => {
  it('detects English market routes', () => {
    expect(detectLocaleFromPathname('/en')).toBe('en');
    expect(detectLocaleFromPathname('/en/pricing')).toBe('en');
  });

  it('detects other supported locale prefixes for future public routes', () => {
    expect(detectLocaleFromPathname('/es')).toBe('es');
    expect(detectLocaleFromPathname('/fr/blog')).toBe('fr');
    expect(detectLocaleFromPathname('/de')).toBe('de');
    expect(detectLocaleFromPathname('/zh-cn')).toBe('zh-CN');
  });

  it('ignores unrelated paths', () => {
    expect(detectLocaleFromPathname('/precos')).toBeNull();
    expect(detectLocaleFromPathname('/english')).toBeNull();
  });
});

describe('SUPPORTED_LOCALES', () => {
  it('has 6 locales', () => {
    expect(SUPPORTED_LOCALES).toEqual(['pt-BR', 'en', 'es', 'fr', 'de', 'zh-CN']);
  });
  it('has a label for every locale', () => {
    for (const l of SUPPORTED_LOCALES) {
      expect(LOCALE_LABELS[l]).toBeTruthy();
    }
  });
});

describe('locale source', () => {
  it('uses a stable cookie name', () => {
    expect(LOCALE_SOURCE_COOKIE).toBe('apex.locale.source');
  });

  it('accepts known source values', () => {
    expect(isValidLocaleSource('auto')).toBe(true);
    expect(isValidLocaleSource('manual')).toBe(true);
    expect(isValidLocaleSource('route')).toBe(true);
    expect(isValidLocaleSource('legacy')).toBe(false);
  });
});
