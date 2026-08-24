import { describe, it, expect } from 'vitest';
import { slugify, uniqueSlug } from './slugify';

describe('slugify', () => {
  it('lowercases and removes accents', () => {
    expect(slugify('Arroz com Frango à Grega')).toBe('arroz-com-frango-a-grega');
  });
  it('collapses separators', () => {
    expect(slugify('  treino   de   peito!!  ')).toBe('treino-de-peito');
  });
  it('truncates to 60 chars', () => {
    const long = 'a'.repeat(200);
    expect(slugify(long).length).toBeLessThanOrEqual(60);
  });
  it('rejects empty after normalization', () => {
    expect(slugify('///')).toBe('conteudo');
  });
  it('handles Portuguese cedilha', () => {
    expect(slugify('Refeição balanceada')).toBe('refeicao-balanceada');
  });
});

describe('uniqueSlug', () => {
  it('returns base when unused', async () => {
    const exists = async () => false;
    expect(await uniqueSlug('treino-peito', exists)).toBe('treino-peito');
  });
  it('appends -2, -3 when collision', async () => {
    const taken = new Set(['treino-peito', 'treino-peito-2']);
    const exists = async (s: string) => taken.has(s);
    expect(await uniqueSlug('treino-peito', exists)).toBe('treino-peito-3');
  });
  it('gives up after 20 tries with short suffix', async () => {
    const exists = async () => true;
    const s = await uniqueSlug('x', exists);
    expect(s).toMatch(/^x-[a-z0-9]{6}$/);
  });
});
