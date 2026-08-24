import { createHmac, createHash } from 'node:crypto';

// Env vars are read lazily (at call time) so tests can set them before invocation
// and so that missing-secret edge cases can be exercised explicitly.
function env() {
  return {
    LIB: process.env.BUNNY_STREAM_LIBRARY_ID ?? '',
    API_KEY: process.env.BUNNY_STREAM_API_KEY ?? '',
    CDN: process.env.BUNNY_STREAM_CDN_HOSTNAME ?? '',
    TOKEN_AUTH_KEY: process.env.BUNNY_STREAM_TOKEN_AUTH_KEY ?? '',
    WEBHOOK_SECRET: process.env.BUNNY_WEBHOOK_SECRET ?? '',
  };
}

/**
 * Generates a signed embed URL for Bunny iframe player.
 * Bunny uses MD5(token_key + video_id + expires) for signature.
 * See: https://docs.bunny.net/reference/security
 */
export function getSignedEmbedUrl(
  videoId: string,
  userId: string,
  expiresInMin = 30
): string {
  const { LIB, TOKEN_AUTH_KEY } = env();
  if (!LIB || !TOKEN_AUTH_KEY) {
    throw new Error('Bunny env vars missing: BUNNY_STREAM_LIBRARY_ID and BUNNY_STREAM_TOKEN_AUTH_KEY required');
  }
  const expires = Math.floor(Date.now() / 1000) + expiresInMin * 60;
  const hash = createHash('sha256').update(`${TOKEN_AUTH_KEY}${videoId}${expires}`).digest('hex');
  const url = new URL(`https://iframe.mediadelivery.net/embed/${LIB}/${videoId}`);
  url.searchParams.set('token', hash);
  url.searchParams.set('expires', String(expires));
  url.searchParams.set('user_id', userId);
  return url.toString();
}

/**
 * Verifies Bunny webhook HMAC signature.
 * Bunny sends signature in `Bunny-Signature` header (HMAC-SHA256 hex).
 */
export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  const { WEBHOOK_SECRET } = env();
  if (!WEBHOOK_SECRET) return false;
  const expected = createHmac('sha256', WEBHOOK_SECRET).update(rawBody).digest('hex');
  return timingSafeEqual(expected, signature);
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export type BunnyProgressEvent = {
  videoId: string;
  userId: string | null;
  watchedSec: number;
  totalSec: number;
  pct: number;
  eventType: 'play' | 'time_update' | 'finished' | 'unknown';
};

/**
 * Parses Bunny webhook body into a normalized event.
 * Bunny webhook payload includes: VideoGuid, EventType, Position (seconds), VideoLength (seconds).
 * Custom userId comes via signed URL ?user_id=... and is echoed back in some events.
 */
export function parseProgressWebhook(payload: unknown): BunnyProgressEvent | null {
  if (!payload || typeof payload !== 'object') return null;
  const p = payload as Record<string, unknown>;
  const videoId = typeof p.VideoGuid === 'string' ? p.VideoGuid : null;
  if (!videoId) return null;
  const watchedSec = typeof p.Position === 'number' ? p.Position : 0;
  const totalSec = typeof p.VideoLength === 'number' ? p.VideoLength : 0;
  const userId = typeof p.UserId === 'string' ? p.UserId : null;
  const pct = totalSec > 0 ? Math.min(100, Math.round((watchedSec / totalSec) * 100)) : 0;
  const eventTypeRaw = typeof p.EventType === 'string' ? p.EventType.toLowerCase() : '';
  const eventType: BunnyProgressEvent['eventType'] =
    eventTypeRaw.includes('play') ? 'play'
    : eventTypeRaw.includes('finish') ? 'finished'
    : eventTypeRaw.includes('time') ? 'time_update'
    : 'unknown';
  return { videoId, userId, watchedSec, totalSec, pct, eventType };
}

/**
 * Requests a signed upload URL from Bunny API. Used by admin form.
 * Returns { videoId, uploadUrl } — admin uploads PUT to uploadUrl with file binary.
 */
export async function requestUploadUrl(videoTitle: string): Promise<{ videoId: string; uploadUrl: string }> {
  const { LIB, API_KEY } = env();
  if (!LIB || !API_KEY) {
    throw new Error('Bunny env vars missing: BUNNY_STREAM_LIBRARY_ID and BUNNY_STREAM_API_KEY required');
  }
  const createRes = await fetch(`https://video.bunnycdn.com/library/${LIB}/videos`, {
    method: 'POST',
    headers: {
      'AccessKey': API_KEY,
      'Content-Type': 'application/json',
      'accept': 'application/json',
    },
    body: JSON.stringify({ title: videoTitle }),
  });
  if (!createRes.ok) {
    throw new Error(`Bunny create video failed: ${createRes.status} ${await createRes.text()}`);
  }
  const created = await createRes.json() as { guid: string };
  const videoId = created.guid;
  const uploadUrl = `https://video.bunnycdn.com/library/${LIB}/videos/${videoId}`;
  return { videoId, uploadUrl };
}

/** CDN hostname helper for player components that may want CDN-direct URLs. */
export function getBunnyCdnHostname(): string {
  return env().CDN;
}
