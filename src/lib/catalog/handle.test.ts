import { describe, it, expect } from 'vitest';
import { validateHandle, normalizeHandle } from './handle';

describe('validateHandle', () => {
  it('aceita handles válidos', () => {
    expect(validateHandle('joao_silva').ok).toBe(true);
    expect(validateHandle('nutri01').ok).toBe(true);
    expect(validateHandle('abc').ok).toBe(true);
  });
  it('rejeita menor que 3 chars', () => {
    expect(validateHandle('ab').ok).toBe(false);
  });
  it('rejeita maior que 20 chars', () => {
    expect(validateHandle('a'.repeat(21)).ok).toBe(false);
  });
  it('rejeita caracteres inválidos', () => {
    expect(validateHandle('João').ok).toBe(false);
    expect(validateHandle('user-name').ok).toBe(false);
    expect(validateHandle('user.name').ok).toBe(false);
  });
  it('rejeita nomes reservados', () => {
    expect(validateHandle('admin').ok).toBe(false);
    expect(validateHandle('apexy').ok).toBe(false);
  });
});

describe('normalizeHandle', () => {
  it('trim + lowercase + tira @', () => {
    expect(normalizeHandle(' @Joao_Silva ')).toBe('joao_silva');
  });
});
