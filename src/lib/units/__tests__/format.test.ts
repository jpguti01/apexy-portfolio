import { describe, expect, it } from 'vitest';
import { formatWeight, formatHeight, formatVolume, formatEnergy } from '../format';

describe('formatWeight', () => {
  it('metric pt-BR', () => expect(formatWeight(74.8, 'metric', 'pt-BR')).toBe('74,8 kg'));
  it('imperial en', () => expect(formatWeight(74.8, 'imperial', 'en')).toBe('165 lb'));
});

describe('formatHeight', () => {
  it('metric pt-BR uses meters', () => expect(formatHeight(178, 'metric', 'pt-BR')).toBe('1,78 m'));
  it('imperial en uses ft/in', () => expect(formatHeight(178, 'imperial', 'en')).toBe(`5'10"`));
});

describe('formatVolume', () => {
  it('metric shows liters when >= 1000ml', () => expect(formatVolume(2000, 'metric', 'pt-BR')).toBe('2 L'));
  it('imperial shows fl oz', () => expect(formatVolume(2000, 'imperial', 'en')).toBe('68 fl oz'));
});

describe('formatEnergy', () => {
  it('kcal is universal (no conversion), localized separators', () => {
    expect(formatEnergy(1850, 'pt-BR')).toBe('1.850 kcal');
    expect(formatEnergy(1850, 'en')).toBe('1,850 kcal');
  });
});
