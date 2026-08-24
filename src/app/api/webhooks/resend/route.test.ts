import { describe, it, expect, vi, beforeEach } from 'vitest';

const insertSpy = vi.fn().mockResolvedValue({ error: null });
vi.mock('@/lib/supabase/server', () => ({
  createAdminClient: () => ({ from: () => ({ insert: insertSpy }) }),
}));

import { POST } from './route';
import { Webhook } from 'standardwebhooks';

beforeEach(() => {
  insertSpy.mockClear();
  vi.stubEnv(
    'RESEND_WEBHOOK_SECRET',
    'whsec_dGVzdGtleXRlc3RrZXl0ZXN0a2V5dGVzdGtleQ==',
  );
});

function signed(payload: object): {
  body: string;
  headers: Record<string, string>;
} {
  const wh = new Webhook('dGVzdGtleXRlc3RrZXl0ZXN0a2V5dGVzdGtleQ==');
  const body = JSON.stringify(payload);
  const id = 'msg_x';
  const ts = Math.floor(Date.now() / 1000).toString();
  const sig = wh.sign(id, new Date(Number(ts) * 1000), body);
  return {
    body,
    headers: { 'webhook-id': id, 'webhook-timestamp': ts, 'webhook-signature': sig },
  };
}

describe('POST /api/webhooks/resend', () => {
  it('insere email_events quando tipo conhecido', async () => {
    const { body, headers } = signed({
      type: 'email.delivered',
      created_at: '2026-05-09T00:00:00Z',
      data: { email_id: 're_1', to: ['x@y.com'], subject: 'S' },
    });
    const res = await POST(
      new Request('http://localhost/x', {
        method: 'POST',
        body,
        headers: { ...headers, 'content-type': 'application/json' },
      }),
    );
    expect(res.status).toBe(200);
    expect(insertSpy).toHaveBeenCalled();
  });

  it('aceita headers svix-* enviados pela Resend', async () => {
    vi.stubEnv(
      'RESEND_WEBHOOK_SECRET',
      'v1,whsec_dGVzdGtleXRlc3RrZXl0ZXN0a2V5dGVzdGtleQ==',
    );
    const { body, headers } = signed({
      type: 'email.sent',
      created_at: '2026-05-09T00:00:00Z',
      data: { email_id: 're_2', to: ['x@y.com'], subject: 'S' },
    });
    const res = await POST(
      new Request('http://localhost/x', {
        method: 'POST',
        body,
        headers: {
          'svix-id': headers['webhook-id'],
          'svix-timestamp': headers['webhook-timestamp'],
          'svix-signature': headers['webhook-signature'],
          'content-type': 'application/json',
        },
      }),
    );
    expect(res.status).toBe(200);
    expect(insertSpy).toHaveBeenCalled();
  });

  it('ignora tipo desconhecido com 200 (idempotencia)', async () => {
    const { body, headers } = signed({ type: 'email.unknown', data: {} });
    const res = await POST(
      new Request('http://localhost/x', { method: 'POST', body, headers }),
    );
    expect(res.status).toBe(200);
    expect(insertSpy).not.toHaveBeenCalled();
  });

  it('rejeita signature inválida com 401', async () => {
    const res = await POST(
      new Request('http://localhost/x', {
        method: 'POST',
        body: '{}',
        headers: {
          'webhook-id': 'a',
          'webhook-timestamp': '0',
          'webhook-signature': 'v1,bad',
        },
      }),
    );
    expect(res.status).toBe(401);
  });
});
