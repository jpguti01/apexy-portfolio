import { describe, it, expect } from 'vitest';
import { isFeatureEnabled, hashToBucket } from './index';
import type { FeatureFlagKey } from './index';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

describe('hashToBucket', () => {
  it('returns stable 0-99 bucket for same id', () => {
    const id = '11111111-2222-3333-4444-555555555555';
    expect(hashToBucket(id)).toBe(hashToBucket(id));
  });
  it('spreads distinct ids across buckets', () => {
    const ids = Array.from({ length: 200 }, (_, i) =>
      `00000000-0000-0000-0000-${String(i).padStart(12, '0')}`
    );
    const buckets = ids.map(hashToBucket);
    const unique = new Set(buckets);
    expect(unique.size).toBeGreaterThan(30);
  });
  it('always returns value in [0, 99]', () => {
    for (let i = 0; i < 50; i++) {
      const id = `00000000-0000-0000-0000-${String(i).padStart(12, '0')}`;
      const b = hashToBucket(id);
      expect(b).toBeGreaterThanOrEqual(0);
      expect(b).toBeLessThan(100);
    }
  });
});

type FlagRow = {
  enabled_globally: boolean;
  rollout_pct: number;
  overrides_profile_ids: string[];
} | null;

function mockSupabase(flag: FlagRow): SupabaseClient<Database> {
  return {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: flag, error: null }),
        }),
      }),
    }),
  } as unknown as SupabaseClient<Database>;
}

describe('isFeatureEnabled', () => {
  it('returns false when flag missing', async () => {
    const sb = mockSupabase(null);
    expect(await isFeatureEnabled(sb, 'catalog_enabled')).toBe(false);
  });

  it('returns true when enabled_globally', async () => {
    const sb = mockSupabase({ enabled_globally: true, rollout_pct: 0, overrides_profile_ids: [] });
    expect(await isFeatureEnabled(sb, 'catalog_enabled')).toBe(true);
  });

  it('returns true when profile in overrides', async () => {
    const pid = '77777777-7777-7777-7777-777777777777';
    const sb = mockSupabase({
      enabled_globally: false,
      rollout_pct: 0,
      overrides_profile_ids: [pid],
    });
    expect(await isFeatureEnabled(sb, 'catalog_enabled', pid)).toBe(true);
  });

  it('returns false when no profileId and not global', async () => {
    const sb = mockSupabase({ enabled_globally: false, rollout_pct: 50, overrides_profile_ids: [] });
    expect(await isFeatureEnabled(sb, 'catalog_enabled')).toBe(false);
  });

  it('honors rollout_pct deterministically', async () => {
    const pid = '11111111-2222-3333-4444-555555555555';
    const bucket = hashToBucket(pid);
    const sbHigh = mockSupabase({
      enabled_globally: false,
      rollout_pct: bucket + 1,
      overrides_profile_ids: [],
    });
    expect(await isFeatureEnabled(sbHigh, 'catalog_enabled', pid)).toBe(true);
    if (bucket > 0) {
      const sbLow = mockSupabase({
        enabled_globally: false,
        rollout_pct: bucket,
        overrides_profile_ids: [],
      });
      expect(await isFeatureEnabled(sbLow, 'catalog_enabled', pid)).toBe(false);
    }
  });

  it('returns true when rollout_pct is 100', async () => {
    const sb = mockSupabase({ enabled_globally: false, rollout_pct: 100, overrides_profile_ids: [] });
    expect(await isFeatureEnabled(sb, 'catalog_enabled', 'any-profile-id')).toBe(true);
  });

  it('accepts tokens_engagement_enabled as a valid key', () => {
    const key: FeatureFlagKey = 'tokens_engagement_enabled';
    expect(typeof key).toBe('string');
  });

  it('accepts catalog_social_enabled as a valid key', () => {
    const key: FeatureFlagKey = 'catalog_social_enabled';
    expect(typeof key).toBe('string');
  });
});
