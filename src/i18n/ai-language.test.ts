import { describe, expect, it } from 'vitest';
import { aiResponseLanguage, aiResponseLanguageInstruction, normalizeLocale } from './ai-language';

describe('AI language preference', () => {
  it.each([
    ['pt-BR', 'Brazilian Portuguese'],
    ['en', 'English'],
    ['es', 'Spanish'],
    ['fr', 'French'],
    ['de', 'German'],
    ['zh-CN', 'Simplified Chinese'],
  ] as const)('maps %s to a response language', (locale, language) => {
    expect(aiResponseLanguage(locale)).toBe(language);
  });

  it('falls back to the product default for invalid data', () => {
    expect(normalizeLocale('it')).toBe('pt-BR');
    expect(aiResponseLanguageInstruction('it')).toContain('Brazilian Portuguese');
  });
});
