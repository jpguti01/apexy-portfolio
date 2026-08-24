// src/lib/marketplace/attribution-server.ts
import 'server-only';
import { cookies } from 'next/headers';
import {
  ATTR_COOKIE,
  COOKIE_MAX_AGE,
  SESSION_COOKIE,
  type AttributionState,
} from './attribution';

export async function readAttrCookie(): Promise<AttributionState | null> {
  const store = await cookies();
  const raw = store.get(ATTR_COOKIE)?.value;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as AttributionState;
    if (!parsed.kind || !parsed.id || !parsed.doctor_id) return null;
    // Expira após 30d (defensivo — cookie já tem max-age)
    if (Date.now() - parsed.ts > COOKIE_MAX_AGE * 1000) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function setAttrCookie(state: Omit<AttributionState, 'ts'>): Promise<void> {
  const store = await cookies();
  const payload: AttributionState = { ...state, ts: Date.now() };
  store.set(ATTR_COOKIE, JSON.stringify(payload), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: COOKIE_MAX_AGE,
    path: '/',
  });
}

export async function clearAttrCookie(): Promise<void> {
  const store = await cookies();
  store.delete(ATTR_COOKIE);
}

export async function getSessionId(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value ?? null;
}
