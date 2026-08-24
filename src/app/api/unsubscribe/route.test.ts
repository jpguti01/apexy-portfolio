import { describe, it, expect, vi, beforeEach } from 'vitest';

const fromMock = vi.fn(() => ({
  update: () => ({
    eq: () => ({
      select: () =>
        Promise.resolve({ data: [{ user_id: 'u1' }], error: null }),
    }),
  }),
}));

vi.mock('@/lib/supabase/server', () => ({
  createAdminClient: () => ({ from: fromMock }),
}));

import { POST } from './route';

beforeEach(() => {
  fromMock.mockClear();
});

describe('POST /api/unsubscribe', () => {
  it('aceita token válido', async () => {
    const res = await POST(
      new Request('http://localhost/x', {
        method: 'POST',
        body: JSON.stringify({ token: 'abc' }),
        headers: { 'content-type': 'application/json' },
      }),
    );
    expect(res.status).toBe(200);
    expect(fromMock).toHaveBeenCalledWith('email_preferences');
  });

  it('rejeita token vazio', async () => {
    const res = await POST(
      new Request('http://localhost/x', {
        method: 'POST',
        body: JSON.stringify({ token: '' }),
        headers: { 'content-type': 'application/json' },
      }),
    );
    expect(res.status).toBe(400);
  });
});
