// src/components/patient/token-toast.test.tsx
//
// Cobertura:
//   - render mostra +N tokens e o reasonLabel
//   - variant 'token_first' renderiza CTA "Saiba mais →"
//   - variant 'token' NÃO renderiza CTA
//   - dismiss após timeout dispara onDismiss
//   - markTokenFirstSeen escreve flag no localStorage
//   - hasTokenFirstBeenSeen lê flag do localStorage

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import {
  TokenToast,
  markTokenFirstSeen,
  hasTokenFirstBeenSeen,
} from './token-toast';

describe('TokenToast', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders delta and reason label', () => {
    render(
      <TokenToast
        data={{ kind: 'token', delta: 1, reasonLabel: 'Check-in com peso' }}
        onDismiss={() => {}}
      />
    );
    // O delta aparece duas vezes: no título e no badge à direita
    expect(screen.getAllByText('+1 tokens').length).toBeGreaterThan(0);
    expect(screen.getByText('Check-in com peso')).toBeInTheDocument();
  });

  it('renders Saiba mais CTA only for token_first variant', () => {
    const { rerender } = render(
      <TokenToast
        data={{ kind: 'token', delta: 1, reasonLabel: 'lbl' }}
        onDismiss={() => {}}
      />
    );
    expect(screen.queryByText(/Saiba mais/)).toBeNull();

    rerender(
      <TokenToast
        data={{ kind: 'token_first', delta: 1, reasonLabel: 'lbl' }}
        onDismiss={() => {}}
      />
    );
    expect(screen.getByText(/Saiba mais/)).toBeInTheDocument();
  });

  it('fires onDismiss after timeout (3s for token, 5s for token_first)', () => {
    const dismiss = vi.fn();
    render(
      <TokenToast
        data={{ kind: 'token', delta: 1, reasonLabel: 'lbl' }}
        onDismiss={dismiss}
      />
    );
    expect(dismiss).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(dismiss).toHaveBeenCalledOnce();
  });

  it('marks first-seen in localStorage when token_first dismisses via timeout', () => {
    const dismiss = vi.fn();
    render(
      <TokenToast
        data={{ kind: 'token_first', delta: 1, reasonLabel: 'lbl' }}
        onDismiss={dismiss}
      />
    );
    expect(localStorage.getItem('apex_token_first_seen')).toBeNull();
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(localStorage.getItem('apex_token_first_seen')).toBe('true');
  });
});

describe('markTokenFirstSeen / hasTokenFirstBeenSeen', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts as not-seen', () => {
    expect(hasTokenFirstBeenSeen()).toBe(false);
  });

  it('round-trips via marker', () => {
    markTokenFirstSeen();
    expect(hasTokenFirstBeenSeen()).toBe(true);
  });
});
