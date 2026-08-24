import { describe, expect, it } from 'vitest';
import { signIntegrationPayload, verifySharedSecret, verifySignedIntegration } from './signed-integration';

describe('signed integrations', () => {
  const secret = 'test-secret';
  const rawBody = JSON.stringify({ phone: '5511999999999', message: 'oi' });
  const nowMs = 1_800_000_000_000;
  const timestamp = String(Math.floor(nowMs / 1000));

  function headers(signature = signIntegrationPayload(secret, timestamp, rawBody)) {
    return new Headers({
      'x-apex-timestamp': timestamp,
      'x-apex-signature': signature,
      'x-apex-request-id': 'req-1',
    });
  }

  it('accepts a fresh valid HMAC', () => {
    expect(verifySignedIntegration({ headers: headers(), rawBody, secret, nowMs })).toEqual({
      ok: true,
      requestId: 'req-1',
    });
  });

  it('rejects modified payloads and expired timestamps', () => {
    expect(verifySignedIntegration({ headers: headers(), rawBody: `${rawBody}x`, secret, nowMs }).ok).toBe(false);
    expect(verifySignedIntegration({ headers: headers(), rawBody, secret, nowMs: nowMs + 301_000 })).toEqual({
      ok: false,
      reason: 'expired',
    });
  });

  it('fails closed when the secret is not configured', () => {
    expect(verifySignedIntegration({ headers: headers(), rawBody, nowMs })).toEqual({
      ok: false,
      reason: 'not_configured',
    });
  });

  it('compares shared secrets without a fail-open fallback', () => {
    expect(verifySharedSecret('secret', 'secret')).toBe(true);
    expect(verifySharedSecret('wrong', 'secret')).toBe(false);
    expect(verifySharedSecret(null, undefined)).toBe(false);
  });
});
