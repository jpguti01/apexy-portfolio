import { describe, it, expect } from 'vitest';
import { canAccess, hasAtLeastTier, TIER_HIERARCHY, FEATURES } from './index';

describe('canAccess', () => {
  it('allows free to access no gated feature', () => {
    expect(canAccess('free', 'specialist_nutrition_plan')).toBe(false);
    expect(canAccess('free', 'inperson_consultation')).toBe(false);
  });

  it('allows pro to access pro-level features but not master-only', () => {
    expect(canAccess('pro', 'specialist_nutrition_plan')).toBe(true);
    expect(canAccess('pro', 'unlimited_nutri_chat')).toBe(true);
    expect(canAccess('pro', 'inperson_consultation')).toBe(false);
  });

  it('allows master to access everything', () => {
    for (const feature of Object.keys(FEATURES) as Array<keyof typeof FEATURES>) {
      expect(canAccess('master', feature)).toBe(true);
    }
  });
});

describe('catalog tier gates', () => {
  it('free cannot catalog_comment', () => {
    expect(canAccess('free', 'catalog_comment')).toBe(false);
  });
  it('pro can catalog_comment', () => {
    expect(canAccess('pro', 'catalog_comment')).toBe(true);
  });
  it('master can catalog_tip', () => {
    expect(canAccess('master', 'catalog_tip')).toBe(true);
  });
  it('free cannot catalog_unlimited_add_to_plan', () => {
    expect(canAccess('free', 'catalog_unlimited_add_to_plan')).toBe(false);
  });
  it('pro can catalog_unlimited_add_to_plan', () => {
    expect(canAccess('pro', 'catalog_unlimited_add_to_plan')).toBe(true);
  });
  it('master has every catalog feature', () => {
    const catalogFeatures = [
      'catalog_comment',
      'catalog_tip',
      'catalog_unlimited_add_to_plan',
      'catalog_unlimited_duets',
      'catalog_substitute_official_meal',
      'catalog_substitute_official_workout',
      'catalog_unlimited_comment',
    ] as const;
    for (const f of catalogFeatures) expect(canAccess('master', f)).toBe(true);
  });

  it('catalog_unlimited_comment is granted only to pro and master', () => {
    expect(canAccess('free', 'catalog_unlimited_comment')).toBe(false);
    expect(canAccess('pro', 'catalog_unlimited_comment')).toBe(true);
    expect(canAccess('master', 'catalog_unlimited_comment')).toBe(true);
  });
});

describe('hasAtLeastTier', () => {
  it('respects hierarchy free < pro < master', () => {
    expect(hasAtLeastTier('free', 'free')).toBe(true);
    expect(hasAtLeastTier('pro', 'free')).toBe(true);
    expect(hasAtLeastTier('master', 'pro')).toBe(true);
    expect(hasAtLeastTier('free', 'pro')).toBe(false);
    expect(hasAtLeastTier('pro', 'master')).toBe(false);
  });

  it('TIER_HIERARCHY is exported with numeric ranks', () => {
    expect(TIER_HIERARCHY.free).toBeLessThan(TIER_HIERARCHY.pro);
    expect(TIER_HIERARCHY.pro).toBeLessThan(TIER_HIERARCHY.master);
  });
});
