import { describe, expect, it } from 'vitest';
import { countryToSystem } from '../detect';

describe('countryToSystem', () => {
  it('US → imperial', () => expect(countryToSystem('US')).toBe('imperial'));
  it('LR → imperial', () => expect(countryToSystem('LR')).toBe('imperial'));
  it('MM → imperial', () => expect(countryToSystem('MM')).toBe('imperial'));
  it('BR → metric', () => expect(countryToSystem('BR')).toBe('metric'));
  it('GB → metric (V1 decision)', () => expect(countryToSystem('GB')).toBe('metric'));
  it('MX → metric', () => expect(countryToSystem('MX')).toBe('metric'));
  it('null → metric', () => expect(countryToSystem(null)).toBe('metric'));
  it('lowercase us → imperial (normalizes case)', () => expect(countryToSystem('us')).toBe('imperial'));
});
