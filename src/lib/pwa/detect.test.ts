import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { isInstalled, isIosSafari, isIosNonSafari } from './detect';

const ORIGINAL_UA = navigator.userAgent;

function setUserAgent(ua: string) {
  Object.defineProperty(navigator, 'userAgent', { value: ua, configurable: true });
}

function restoreUserAgent() {
  Object.defineProperty(navigator, 'userAgent', { value: ORIGINAL_UA, configurable: true });
}

describe('isIosSafari', () => {
  afterEach(restoreUserAgent);

  it('returns true for iPhone Safari UA', () => {
    setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1');
    expect(isIosSafari()).toBe(true);
  });

  it('returns false for Chrome iOS (CriOS)', () => {
    setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0 Mobile/15E148 Safari/604.1');
    expect(isIosSafari()).toBe(false);
  });

  it('returns false for Firefox iOS (FxiOS)', () => {
    setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/120.0 Mobile/15E148 Safari/604.1');
    expect(isIosSafari()).toBe(false);
  });

  it('returns false for desktop Safari', () => {
    setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15');
    expect(isIosSafari()).toBe(false);
  });

  it('returns false for Android Chrome', () => {
    setUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36');
    expect(isIosSafari()).toBe(false);
  });
});

describe('isIosNonSafari', () => {
  afterEach(restoreUserAgent);

  it('returns true for Chrome iOS', () => {
    setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0 Mobile/15E148 Safari/604.1');
    expect(isIosNonSafari()).toBe(true);
  });

  it('returns false for iPhone Safari', () => {
    setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1');
    expect(isIosNonSafari()).toBe(false);
  });

  it('returns false for Android', () => {
    setUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36');
    expect(isIosNonSafari()).toBe(false);
  });
});

function mockMatchMedia(matchesQuery: (q: string) => boolean) {
  Object.defineProperty(window, 'matchMedia', {
    value: (query: string) => ({
      matches: matchesQuery(query),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
    configurable: true,
    writable: true,
  });
}

describe('isInstalled', () => {
  beforeEach(() => {
    mockMatchMedia(() => false);
  });

  afterEach(() => {
    delete (window.navigator as { standalone?: boolean }).standalone;
  });

  it('returns false when not standalone', () => {
    expect(isInstalled()).toBe(false);
  });

  it('returns true when display-mode standalone matches', () => {
    mockMatchMedia(q => q === '(display-mode: standalone)');
    expect(isInstalled()).toBe(true);
  });

  it('returns true when navigator.standalone is true (iOS legacy)', () => {
    (window.navigator as { standalone?: boolean }).standalone = true;
    expect(isInstalled()).toBe(true);
  });
});
