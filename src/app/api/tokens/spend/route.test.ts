// src/app/api/tokens/spend/route.test.ts
//
// Cobertura de POST /api/tokens/spend.
// Estratégia (mesmo molde de catalog/comments/route.test.ts):
//   - mock createClient (auth + profile/patient lookups)
//   - mock spendTokensWithClient (lib é coberta em spend.test.ts)
// Testa apenas a tradução do resultado lib → HTTP.

import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

vi.mock('@/lib/tokens', () => ({
  spendTokensWithClient: vi.fn(),
}));

import { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { spendTokensWithClient } from '@/lib/tokens';
import { POST } from './route';

const USER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const PROFILE = '11111111-1111-4111-8111-111111111111';
const PATIENT = '22222222-2222-4222-8222-222222222222';

interface StubOptions {
  user: { id: string } | null;
  profile: { id: string } | null;
  patient: { id: string } | null;
}

function makeSb({ user, profile, patient }: StubOptions) {
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user }, error: null }),
    },
    from: vi.fn().mockImplementation((table: string) => {
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: vi.fn().mockResolvedValue({ data: profile, error: null }),
            }),
          }),
        };
      }
      if (table === 'patients') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: vi.fn().mockResolvedValue({ data: patient, error: null }),
            }),
          }),
        };
      }
      throw new Error(`unexpected sb.from('${table}') in test`);
    }),
  };
}

function jsonReq(body: unknown): NextRequest {
  return new NextRequest('http://localhost/api/tokens/spend', {
    method: 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  });
}

beforeEach(() => {
  vi.mocked(createClient).mockReset();
  vi.mocked(spendTokensWithClient).mockReset();
});

describe('POST /api/tokens/spend', () => {
  it('anon → 401', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: null, profile: null, patient: null })
    );
    const res = await POST(jsonReq({ feature: 'nutri_msg' }));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'unauthorized' });
    expect(spendTokensWithClient).not.toHaveBeenCalled();
  });

  it('no profile → 404', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: null, patient: null })
    );
    const res = await POST(jsonReq({ feature: 'nutri_msg' }));
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'no_profile' });
  });

  it('no patient → 404', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE }, patient: null })
    );
    const res = await POST(jsonReq({ feature: 'nutri_msg' }));
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'no_patient' });
  });

  it('invalid body (missing feature) → 400', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE }, patient: { id: PATIENT } })
    );
    const res = await POST(jsonReq({}));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'invalid_input' });
    expect(spendTokensWithClient).not.toHaveBeenCalled();
  });

  it('invalid feature value → 400', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE }, patient: { id: PATIENT } })
    );
    const res = await POST(jsonReq({ feature: 'evil' }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'invalid_input' });
  });

  it('malformed JSON → 400', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE }, patient: { id: PATIENT } })
    );
    const req = new NextRequest('http://localhost/api/tokens/spend', {
      method: 'POST',
      body: '{not json',
      headers: { 'content-type': 'application/json' },
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'invalid_input' });
  });

  it('successful spend → 200 with cost + balance_after', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE }, patient: { id: PATIENT } })
    );
    vi.mocked(spendTokensWithClient).mockResolvedValue({
      ok: true,
      cost: 1,
      balance_after: 9,
    });
    const res = await POST(jsonReq({ feature: 'nutri_msg' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, cost: 1, balance_after: 9 });
    const args = vi.mocked(spendTokensWithClient).mock.calls[0]!;
    expect(args[1]).toBe(PATIENT);
    expect(args[2]).toBe('nutri_msg');
  });

  it('insufficient → 402 with cost', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE }, patient: { id: PATIENT } })
    );
    vi.mocked(spendTokensWithClient).mockResolvedValue({
      ok: false,
      cost: 5,
      reason: 'insufficient',
    });
    const res = await POST(jsonReq({ feature: 'plan_regen' }));
    expect(res.status).toBe(402);
    expect(await res.json()).toEqual({ error: 'insufficient_tokens', cost: 5 });
  });

  it('unknown_feature from lib → 400 (invalid_feature)', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE }, patient: { id: PATIENT } })
    );
    vi.mocked(spendTokensWithClient).mockResolvedValue({
      ok: false,
      cost: 0,
      reason: 'unknown_feature',
    });
    const res = await POST(jsonReq({ feature: 'nutri_msg' }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'invalid_feature' });
  });

  it('feature_disabled → 500', async () => {
    vi.mocked(createClient).mockResolvedValue(
      // @ts-expect-error — partial stub
      makeSb({ user: { id: USER }, profile: { id: PROFILE }, patient: { id: PATIENT } })
    );
    vi.mocked(spendTokensWithClient).mockResolvedValue({
      ok: false,
      cost: 1,
      reason: 'feature_disabled',
    });
    const res = await POST(jsonReq({ feature: 'nutri_msg' }));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'spend_failed' });
  });
});
