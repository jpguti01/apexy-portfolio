import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifyPaddleSignature } from '../verify-signature';

describe('verifyPaddleSignature', () => {
  it('accepts a valid Paddle signature', () => {
    const rawBody = JSON.stringify({ event_id: 'evt_123', event_type: 'transaction.completed' });
    const secret = 'pdl_ntfset_test_secret';
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const h1 = createHmac('sha256', secret).update(`${timestamp}:${rawBody}`).digest('hex');

    expect(
      verifyPaddleSignature({
        rawBody,
        secret,
        signatureHeader: `ts=${timestamp};h1=${h1}`,
      }),
    ).toBe(true);
  });

  it('rejects a tampered payload', () => {
    const rawBody = JSON.stringify({ event_id: 'evt_123' });
    const secret = 'pdl_ntfset_test_secret';
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const h1 = createHmac('sha256', secret).update(`${timestamp}:${rawBody}`).digest('hex');

    expect(
      verifyPaddleSignature({
        rawBody: JSON.stringify({ event_id: 'evt_changed' }),
        secret,
        signatureHeader: `ts=${timestamp};h1=${h1}`,
      }),
    ).toBe(false);
  });
});
