import { createHmac, timingSafeEqual } from 'node:crypto';

function parsePaddleSignature(header: string): { timestamp: string; signature: string } | null {
  const parts = new Map(
    header
      .split(';')
      .map((part) => part.trim().split('='))
      .filter((part): part is [string, string] => part.length === 2),
  );
  const timestamp = parts.get('ts');
  const signature = parts.get('h1');
  if (!timestamp || !signature) return null;
  return { timestamp, signature };
}

export function verifyPaddleSignature(args: {
  rawBody: string;
  signatureHeader: string | null;
  secret: string | undefined;
  toleranceSeconds?: number;
}): boolean {
  if (!args.secret || !args.signatureHeader) return false;

  const parsed = parsePaddleSignature(args.signatureHeader);
  if (!parsed) return false;

  const toleranceSeconds = args.toleranceSeconds ?? 300;
  const timestampSeconds = Number(parsed.timestamp);
  if (!Number.isFinite(timestampSeconds)) return false;
  const ageSeconds = Math.abs(Date.now() / 1000 - timestampSeconds);
  if (ageSeconds > toleranceSeconds) return false;

  const signedPayload = `${parsed.timestamp}:${args.rawBody}`;
  const expected = createHmac('sha256', args.secret).update(signedPayload).digest('hex');

  const expectedBuffer = Buffer.from(expected, 'hex');
  const receivedBuffer = Buffer.from(parsed.signature, 'hex');
  if (expectedBuffer.length !== receivedBuffer.length) return false;
  return timingSafeEqual(expectedBuffer, receivedBuffer);
}
