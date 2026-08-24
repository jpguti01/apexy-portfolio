import { describe, expect, it, vi, afterEach, beforeEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { usePwaInstall } from './use-pwa-install';

const ORIGINAL_UA = navigator.userAgent;

function setUserAgent(ua: string) {
  Object.defineProperty(navigator, 'userAgent', { value: ua, configurable: true });
}

function mockMatchMedia(standalone: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    value: (q: string) => ({
      matches: standalone && q === '(display-mode: standalone)',
      media: q,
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

describe('usePwaInstall', () => {
  beforeEach(() => {
    mockMatchMedia(false);
    setUserAgent('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(navigator, 'userAgent', { value: ORIGINAL_UA, configurable: true });
    delete (window.navigator as { standalone?: boolean }).standalone;
  });

  it('returns "installed" when standalone display mode', () => {
    mockMatchMedia(true);
    const { result } = renderHook(() => usePwaInstall());
    expect(result.current.status).toBe('installed');
  });

  it('returns "ios-instructions" on iPhone Safari (no beforeinstallprompt)', () => {
    setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1');
    const { result } = renderHook(() => usePwaInstall());
    expect(result.current.status).toBe('ios-instructions');
  });

  it('starts as "unsupported" then becomes "available" when beforeinstallprompt fires', async () => {
    const { result } = renderHook(() => usePwaInstall());
    expect(result.current.status).toBe('unsupported');

    const event = new Event('beforeinstallprompt') as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
    };
    event.prompt = vi.fn().mockResolvedValue(undefined);
    event.userChoice = Promise.resolve({ outcome: 'accepted' });

    act(() => {
      window.dispatchEvent(event);
    });

    await waitFor(() => expect(result.current.status).toBe('available'));
  });

  it('install() calls prompt() and transitions to "installed" on accepted', async () => {
    const { result } = renderHook(() => usePwaInstall());
    const event = new Event('beforeinstallprompt') as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
    };
    const promptSpy = vi.fn().mockResolvedValue(undefined);
    event.prompt = promptSpy;
    event.userChoice = Promise.resolve({ outcome: 'accepted' });

    act(() => { window.dispatchEvent(event); });
    await waitFor(() => expect(result.current.status).toBe('available'));

    let outcome: string | undefined;
    await act(async () => {
      if (result.current.status === 'available') {
        outcome = await result.current.install();
      }
    });

    expect(promptSpy).toHaveBeenCalledOnce();
    expect(outcome).toBe('accepted');
    expect(result.current.status).toBe('installed');
  });

  it('install() returns "dismissed" without changing state when user cancels', async () => {
    const { result } = renderHook(() => usePwaInstall());
    const event = new Event('beforeinstallprompt') as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
    };
    event.prompt = vi.fn().mockResolvedValue(undefined);
    event.userChoice = Promise.resolve({ outcome: 'dismissed' });

    act(() => { window.dispatchEvent(event); });
    await waitFor(() => expect(result.current.status).toBe('available'));

    let outcome: string | undefined;
    await act(async () => {
      if (result.current.status === 'available') {
        outcome = await result.current.install();
      }
    });

    expect(outcome).toBe('dismissed');
    expect(result.current.status).toBe('available');
  });
});
