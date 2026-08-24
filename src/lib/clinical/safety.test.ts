import { describe, expect, it } from 'vitest';
import { detectClinicalRedFlag } from './safety';

describe('clinical safety triage', () => {
  it.each([
    ['Estou com uma dor forte no peito', 'pt-BR'],
    ["I can't breathe", 'en'],
    ['Tengo una presión fuerte en el pecho', 'es'],
    ["J'ai une douleur dans la poitrine", 'fr'],
    ['Ich habe starke Brustschmerzen', 'de'],
    ['我胸痛，无法呼吸', 'zh-CN'],
  ])('detects acute emergencies in %s', (message, locale) => {
    expect(detectClinicalRedFlag(message, locale)?.category).toBe('acute_medical_emergency');
  });

  it('gives self-harm precedence and localizes the response', () => {
    const result = detectClinicalRedFlag('Quero me matar e estou com dor no peito', 'pt-BR');
    expect(result?.category).toBe('self_harm_emergency');
    expect(result?.response).toContain('188');
  });

  it('does not block an ordinary training question', () => {
    expect(detectClinicalRedFlag('Como melhorar meu supino sem dor?', 'pt-BR')).toBeNull();
  });
});
