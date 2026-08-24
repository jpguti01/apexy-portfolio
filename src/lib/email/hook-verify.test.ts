import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Webhook } from 'standardwebhooks';
import { verifySupabaseAuthHook } from './hook-verify';

describe('verifySupabaseAuthHook', () => {
  beforeEach(() => {
    vi.stubEnv(
      'SUPABASE_AUTH_HOOK_SECRET',
      'v1,whsec_dGVzdGtleXRlc3RrZXl0ZXN0a2V5dGVzdGtleQ==',
    );
  });

  it('aceita payload com assinatura válida', () => {
    const payload = JSON.stringify({ user: { id: 'u1' } });
    const wh = new Webhook('dGVzdGtleXRlc3RrZXl0ZXN0a2V5dGVzdGtleQ==');
    const id = 'msg_123';
    const ts = Math.floor(Date.now() / 1000).toString();
    const sig = wh.sign(id, new Date(Number(ts) * 1000), payload);

    const result = verifySupabaseAuthHook(payload, {
      'webhook-id': id,
      'webhook-timestamp': ts,
      'webhook-signature': sig,
    });
    expect(result).toEqual({ user: { id: 'u1' } });
  });

  it('rejeita assinatura inválida', () => {
    expect(() =>
      verifySupabaseAuthHook('{}', {
        'webhook-id': 'x',
        'webhook-timestamp': '0',
        'webhook-signature': 'v1,wrong',
      }),
    ).toThrow();
  });

  it('aceita secret no formato whsec_<base64> (sem v1, prefix)', () => {
    vi.stubEnv(
      'SUPABASE_AUTH_HOOK_SECRET',
      'whsec_dGVzdGtleXRlc3RrZXl0ZXN0a2V5dGVzdGtleQ==',
    );
    const payload = JSON.stringify({ ok: true });
    const wh = new Webhook('dGVzdGtleXRlc3RrZXl0ZXN0a2V5dGVzdGtleQ==');
    const id = 'msg_456';
    const ts = Math.floor(Date.now() / 1000).toString();
    const sig = wh.sign(id, new Date(Number(ts) * 1000), payload);
    const result = verifySupabaseAuthHook(payload, {
      'webhook-id': id,
      'webhook-timestamp': ts,
      'webhook-signature': sig,
    });
    expect(result).toEqual({ ok: true });
  });
});
