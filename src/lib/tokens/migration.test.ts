// Smoke test for the tokens_engagement migration (20260425_005).
//
// IMPORTANT: This suite exercises the live Supabase project to verify schema
// shape (columns, tables, CHECK constraints). It will FAIL until the migration
// `20260425_005_tokens_engagement.sql` is applied to the project — the human
// controller applies migrations manually (see plan Task 1, Step 4).
//
// Local TDD flow:
//   1. Run with no migration applied   -> expected FAIL (relations/columns missing).
//   2. Apply migration via Supabase dashboard (your project ref).
//   3. Re-run                          -> expected PASS.
//
// Requires env vars NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
import { describe, it, expect } from 'vitest';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const hasEnv = !!(supabaseUrl && serviceKey);

// Skip suite when env vars não estão presentes (CI sem .env.local) — esses são
// integration tests que tocam o Supabase real, não unit tests.
const describeIfEnv = hasEnv ? describe : describe.skip;
const sb = hasEnv ? createClient(supabaseUrl!, serviceKey!) : null!;

describeIfEnv('tokens migration schema', () => {
  it('patients has tokens columns', async () => {
    const { error: selErr } = await sb
      .from('patients')
      .select('id, tokens_balance, tokens_earned_30d, tokens_30d_recalc_at')
      .limit(1);
    expect(selErr).toBeNull();
  });

  it('token_transactions table exists with reason check', async () => {
    const { error } = await sb
      .from('token_transactions')
      .insert({ patient_id: '00000000-0000-0000-0000-000000000000', delta: 1, reason: 'invalid_reason' });
    expect(error?.message).toMatch(/check|constraint/i);
  });

  it('share_links and share_link_clicks exist', async () => {
    const { error: e1 } = await sb.from('share_links').select('id').limit(1);
    const { error: e2 } = await sb.from('share_link_clicks').select('share_link_id').limit(1);
    expect(e1).toBeNull();
    expect(e2).toBeNull();
  });

  it('milestone_claims table exists', async () => {
    const { error: e } = await sb.from('milestone_claims').select('id').limit(1);
    expect(e).toBeNull();
  });

  // TODO: needs seeded fixture; will be exercised in milestones.test.ts (Task 9).
  it.skip('milestone_claims enforces unique on (patient, code, source)', async () => {
    // Deferred to integration tests downstream once a seeded patient fixture is available.
  });

  it('subscription_events.reason accepts "reward"', async () => {
    const { error } = await sb.from('subscription_events').insert({
      patient_id: '00000000-0000-0000-0000-000000000000',
      to_tier: 'pro',
      reason: 'reward',
    });
    // FK violation is acceptable; CHECK violation on reason is NOT.
    expect(error?.message ?? '').not.toMatch(/reason.*check|reason_check/i);
  });
});
