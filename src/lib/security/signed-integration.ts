import { createHmac, timingSafeEqual } from 'node:crypto';

const DEFAULT_MAX_AGE_SECONDS = 300;

export type SignedIntegrationResult =
  | { ok: true; requestId: string }
  | { ok: false; reason: 'not_configured' | 'missing_headers' | 'expired' | 'invalid_signature' };

function constantTimeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left, 'utf8');
  const rightBuffer = Buffer.from(right, 'utf8');
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export function verifySharedSecret(provided: string | null | undefined, expected: string | undefined): boolean {
  return Boolean(provided && expected && constantTimeEqual(provided, expected));
}

export function signIntegrationPayload(secret: string, timestamp: string, rawBody: string): string {
  return createHmac('sha256', secret).update(`${timestamp}.${rawBody}`, 'utf8').digest('hex');
}

export function verifySignedIntegration(input: {
  headers: Headers;
  rawBody: string;
  secret?: string;
  nowMs?: number;
  maxAgeSeconds?: number;
}): SignedIntegrationResult {
  if (!input.secret) return { ok: false, reason: 'not_configured' };

  const timestamp = input.headers.get('x-apex-timestamp')?.trim() ?? '';
  const signature = input.headers.get('x-apex-signature')?.trim().toLowerCase() ?? '';
  const requestId = input.headers.get('x-apex-request-id')?.trim() ?? '';
  if (!timestamp || !signature || !requestId) return { ok: false, reason: 'missing_headers' };

  const timestampMs = Number(timestamp) * 1000;
  if (!Number.isFinite(timestampMs)) return { ok: false, reason: 'expired' };
  const ageMs = Math.abs((input.nowMs ?? Date.now()) - timestampMs);
  if (ageMs > (input.maxAgeSeconds ?? DEFAULT_MAX_AGE_SECONDS) * 1000) {
    return { ok: false, reason: 'expired' };
  }

  const expected = signIntegrationPayload(input.secret, timestamp, input.rawBody);
  if (!constantTimeEqual(signature, expected)) return { ok: false, reason: 'invalid_signature' };
  return { ok: true, requestId };
}
