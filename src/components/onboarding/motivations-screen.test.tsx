import { describe, expect, it } from 'vitest';
import {
  MOTIVATIONS,
  MAX_MOTIVATIONS,
  filterMotivationsForSex,
  isMotivationSlug,
} from '@/lib/onboarding/motivations';

describe('lib/onboarding/motivations', () => {
  it('exposes exactly 10 motivations', () => {
    expect(MOTIVATIONS).toHaveLength(10);
  });

  it('caps selection at 3', () => {
    expect(MAX_MOTIVATIONS).toBe(3);
  });

  it('isMotivationSlug accepts valid slugs', () => {
    expect(isMotivationSlug('fat_loss')).toBe(true);
    expect(isMotivationSlug('mental_health')).toBe(true);
  });

  it('isMotivationSlug rejects invalid input', () => {
    expect(isMotivationSlug('lose_weight')).toBe(false);
    expect(isMotivationSlug('')).toBe(false);
    expect(isMotivationSlug(null)).toBe(false);
    expect(isMotivationSlug(42)).toBe(false);
  });

  describe('filterMotivationsForSex', () => {
    it('hides womens_health for male', () => {
      const result = filterMotivationsForSex('M');
      expect(result.find((m) => m.slug === 'womens_health')).toBeUndefined();
    });

    it('shows womens_health for female', () => {
      const result = filterMotivationsForSex('F');
      expect(result.find((m) => m.slug === 'womens_health')).toBeDefined();
    });

    it('hides womens_health when sex is null', () => {
      const result = filterMotivationsForSex(null);
      expect(result.find((m) => m.slug === 'womens_health')).toBeUndefined();
    });

    it('always includes universal slugs regardless of sex', () => {
      for (const sex of ['M', 'F', null] as const) {
        const result = filterMotivationsForSex(sex);
        expect(result.find((m) => m.slug === 'fat_loss')).toBeDefined();
        expect(result.find((m) => m.slug === 'mental_health')).toBeDefined();
      }
    });
  });
});
