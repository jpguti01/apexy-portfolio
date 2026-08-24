/**
 * Smoke tests for the creator_follows migration (20260426_002_creator_follows.sql).
 *
 * Requires the migration to be applied against the Supabase project pointed at
 * by NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY. Without those env
 * vars the suite is skipped (CI without DB credentials should not fail).
 *
 * Run with:
 *   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
 *   npx vitest run src/lib/catalog/social/migration_follows.test.ts
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

// creator_follows ainda não existe no Database gerado e creator_profiles
// não tem followers_count/following_count nos types regenerados (Task 2 do controller
// de regeneração roda depois). Schemas inline pra tipar o cliente sem cair em `any`.
type CreatorFollowsRow = {
  follower_profile_id: string;
  followee_profile_id: string;
  created_at: string;
};
type CreatorFollowsInsert = {
  follower_profile_id: string;
  followee_profile_id: string;
  created_at?: string;
};
type CreatorFollowsUpdate = Partial<CreatorFollowsInsert>;

type FollowsSchema = {
  public: {
    Tables: {
      creator_follows: {
        Row: CreatorFollowsRow;
        Insert: CreatorFollowsInsert;
        Update: CreatorFollowsUpdate;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

// Override pra ler os contadores novos sem regenerar Database.
type CreatorProfilesCountersRow = {
  profile_id: string;
  followers_count: number;
  following_count: number;
};
type CountersSchema = {
  public: {
    Tables: {
      creator_profiles: {
        Row: CreatorProfilesCountersRow;
        Insert: CreatorProfilesCountersRow;
        Update: Partial<CreatorProfilesCountersRow>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const skip = !SUPABASE_URL || !SERVICE_KEY;

describe.skipIf(skip)('creator_follows migration schema', () => {
  let core: SupabaseClient<Database>;
  let follows: SupabaseClient<FollowsSchema>;
  let counters: SupabaseClient<CountersSchema>;

  let followerProfileId: string;
  let followeeProfileId: string;

  const stamp = Date.now();
  const createdProfileIds: string[] = [];

  // Lê contadores diretamente da source-of-truth pós-trigger.
  const readCounters = async (profileId: string) => {
    const { data, error } = await counters
      .from('creator_profiles')
      .select('followers_count, following_count')
      .eq('profile_id', profileId)
      .single();
    if (error) throw new Error(`read_counters_failed: ${error.message}`);
    return data;
  };

  beforeAll(async () => {
    core = createClient<Database>(SUPABASE_URL!, SERVICE_KEY!);
    follows = createClient<FollowsSchema>(SUPABASE_URL!, SERVICE_KEY!);
    counters = createClient<CountersSchema>(SUPABASE_URL!, SERVICE_KEY!);

    const { data: follower, error: fErr } = await core
      .from('profiles')
      .insert({
        user_id: crypto.randomUUID(),
        role: 'patient',
        name: `Follows Migration Follower ${stamp}`,
      })
      .select('id')
      .single();
    if (fErr || !follower) throw new Error(`follower_profile_insert_failed: ${fErr?.message}`);
    followerProfileId = follower.id;
    createdProfileIds.push(followerProfileId);

    const { data: followee, error: feErr } = await core
      .from('profiles')
      .insert({
        user_id: crypto.randomUUID(),
        role: 'patient',
        name: `Follows Migration Followee ${stamp}`,
      })
      .select('id')
      .single();
    if (feErr || !followee) throw new Error(`followee_profile_insert_failed: ${feErr?.message}`);
    followeeProfileId = followee.id;
    createdProfileIds.push(followeeProfileId);

    // Trigger só atualiza linhas já existentes em creator_profiles, então
    // as duas pontas precisam ter creator_profile pra os contadores
    // se moverem (caso real em prod: só criadores são contados).
    const { error: cf1Err } = await core.from('creator_profiles').insert({
      profile_id: followerProfileId,
      handle: `follower_${stamp}`,
    });
    if (cf1Err) throw new Error(`follower_creator_profile_insert_failed: ${cf1Err.message}`);

    const { error: cf2Err } = await core.from('creator_profiles').insert({
      profile_id: followeeProfileId,
      handle: `followee_${stamp}`,
    });
    if (cf2Err) throw new Error(`followee_creator_profile_insert_failed: ${cf2Err.message}`);
  });

  afterAll(async () => {
    // creator_follows é cascateada via profiles ON DELETE CASCADE; basta apagar profiles.
    if (createdProfileIds.length > 0) {
      await core.from('profiles').delete().in('id', createdProfileIds);
    }
  });

  it('rejects self-follow via CHECK constraint', async () => {
    const { error } = await follows.from('creator_follows').insert({
      follower_profile_id: followerProfileId,
      followee_profile_id: followerProfileId,
    });

    expect(error).not.toBeNull();
    expect(error?.message).toMatch(/violates check constraint/i);
  });

  it('insert valid follow → counters increment for both ends', async () => {
    const before = {
      follower: await readCounters(followerProfileId),
      followee: await readCounters(followeeProfileId),
    };

    const { error } = await follows.from('creator_follows').insert({
      follower_profile_id: followerProfileId,
      followee_profile_id: followeeProfileId,
    });
    expect(error).toBeNull();

    const after = {
      follower: await readCounters(followerProfileId),
      followee: await readCounters(followeeProfileId),
    };

    expect(after.follower.following_count).toBe(before.follower.following_count + 1);
    expect(after.followee.followers_count).toBe(before.followee.followers_count + 1);
  });

  it('rejects duplicate (follower, followee) via PK', async () => {
    const { error } = await follows.from('creator_follows').insert({
      follower_profile_id: followerProfileId,
      followee_profile_id: followeeProfileId,
    });

    expect(error).not.toBeNull();
    expect(error?.message).toMatch(/duplicate key|unique constraint/i);
  });

  it('delete follow → counters decrement (and never go negative)', async () => {
    const before = {
      follower: await readCounters(followerProfileId),
      followee: await readCounters(followeeProfileId),
    };

    const { error } = await follows
      .from('creator_follows')
      .delete()
      .eq('follower_profile_id', followerProfileId)
      .eq('followee_profile_id', followeeProfileId);
    expect(error).toBeNull();

    const after = {
      follower: await readCounters(followerProfileId),
      followee: await readCounters(followeeProfileId),
    };

    expect(after.follower.following_count).toBe(Math.max(before.follower.following_count - 1, 0));
    expect(after.followee.followers_count).toBe(Math.max(before.followee.followers_count - 1, 0));
    expect(after.follower.following_count).toBeGreaterThanOrEqual(0);
    expect(after.followee.followers_count).toBeGreaterThanOrEqual(0);
  });

  it('cascade delete: removing follower profile removes their follows', async () => {
    const { data: tempFollower, error: tempErr } = await core
      .from('profiles')
      .insert({
        user_id: crypto.randomUUID(),
        role: 'patient',
        name: `Cascade Follower ${stamp}`,
      })
      .select('id')
      .single();
    expect(tempErr).toBeNull();
    if (!tempFollower?.id) throw new Error('temp_follower_insert_failed');

    const { error: insertErr } = await follows.from('creator_follows').insert({
      follower_profile_id: tempFollower.id,
      followee_profile_id: followeeProfileId,
    });
    expect(insertErr).toBeNull();

    const { error: deleteErr } = await core.from('profiles').delete().eq('id', tempFollower.id);
    expect(deleteErr).toBeNull();

    const { data: orphan, error: lookupErr } = await follows
      .from('creator_follows')
      .select('follower_profile_id')
      .eq('follower_profile_id', tempFollower.id)
      .maybeSingle();

    expect(lookupErr).toBeNull();
    expect(orphan).toBeNull();
  });
});
