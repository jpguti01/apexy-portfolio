import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
  createAdminClient: vi.fn(),
}));
vi.mock('@/lib/rewards/referral', () => ({
  REF_COOKIE: 'apx_ref',
  captureReferralOnSignup: vi.fn(),
  hashIpUa: vi.fn(() => 'hash'),
}));

import { createAdminClient, createClient } from '@/lib/supabase/server';
import { POST } from './route';

function request(body: unknown) {
  return new NextRequest('http://localhost/api/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe('POST /api/register authorization', () => {
  it('rejects requests without an authenticated session', async () => {
    vi.mocked(createClient).mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) },
    } as never);

    const response = await POST(request({ name: 'Ana', role: 'patient', cpf: '52998224725' }));

    expect(response.status).toBe(401);
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  it('ignores a forged user_id and mutates only the session user', async () => {
    const targetedUserIds: string[] = [];
    vi.mocked(createClient).mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'session-user' } } }) },
    } as never);

    const admin = {
      from: vi.fn((table: string) => {
        if (table === 'profiles') {
          return {
            upsert: vi.fn((payload: { user_id: string }) => {
              targetedUserIds.push(payload.user_id);
              return {
                select: vi.fn(() => ({
                  single: vi.fn().mockResolvedValue({ data: { id: 'profile-1' }, error: null }),
                })),
              };
            }),
          };
        }
        if (table === 'patients') {
          return { delete: vi.fn(() => ({ eq: vi.fn().mockResolvedValue({ error: null }) })) };
        }
        if (table === 'doctors') {
          return { upsert: vi.fn().mockResolvedValue({ error: null }) };
        }
        throw new Error(`unexpected table ${table}`);
      }),
    };
    vi.mocked(createAdminClient).mockReturnValue(admin as never);

    const response = await POST(request({
      user_id: 'victim-user',
      name: 'Ana',
      role: 'doctor',
      phone: '5511999999999',
      specialty: 'nutricionista',
    }));

    expect(response.status).toBe(200);
    expect(targetedUserIds).toEqual(['session-user']);
  });
});
