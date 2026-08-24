import { describe, expect, it } from 'vitest';
import { formatPrice } from '../format';

// Intl usa NBSP/narrow-NBSP entre símbolo e número; \s captura ambos em JS.
const norm = (s: string) => s.replace(/\s/g, ' ');

describe('formatPrice', () => {
  it('BR mostra BRL puro', () => {
    expect(norm(formatPrice(79, 'BR', 'pt-BR'))).toBe('R$ 79,00');
  });
  it('US mostra aproximado USD + cobrança real BRL', () => {
    const out = formatPrice(79, 'US', 'en');
    expect(out).toContain('$');
    expect(out).toContain('R$79');
  });
  it('país sem câmbio cai em BRL puro', () => {
    expect(norm(formatPrice(79, 'ZZ', 'pt-BR'))).toBe('R$ 79,00');
  });
});
