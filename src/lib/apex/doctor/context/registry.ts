import { buildPatientContext } from "./patient";
import { buildLeadContext } from "./lead";
import { buildPaymentContext } from "./payment";
import type { ContextRef } from "./types";
import type { ApexUserContext, SupabaseAdminClient } from "../types";

const CONTEXT_CACHE_TTL_MS = 20_000;
const MAX_CONTEXT_CACHE_ENTRIES = 200;
const contextCache = new Map<
  string,
  { expiresAt: number; value: Promise<string | null> }
>();

function contextCacheKey(ref: ContextRef, user: ApexUserContext): string {
  return `${user.role}:${user.doctorId ?? user.profileId}:${ref.type}:${ref.id}`;
}

export async function buildContextForRef(
  ref: ContextRef | null,
  user: ApexUserContext,
  supabase: SupabaseAdminClient,
): Promise<string | null> {
  if (!ref) return null;

  const now = Date.now();
  const key = contextCacheKey(ref, user);
  const cached = contextCache.get(key);
  if (cached && cached.expiresAt > now) return cached.value;
  if (cached) contextCache.delete(key);

  const value: Promise<string | null> = (async () => {
    switch (ref.type) {
      case "patient":
        return buildPatientContext(ref.id, user, supabase);
      case "lead":
        return buildLeadContext(ref.id, user, supabase);
      case "payment":
        return buildPaymentContext(ref.id, user, supabase);
    }
    return null;
  })();

  contextCache.set(key, {
    expiresAt: now + CONTEXT_CACHE_TTL_MS,
    value,
  });
  void value.catch(() => contextCache.delete(key));

  if (contextCache.size > MAX_CONTEXT_CACHE_ENTRIES) {
    for (const [cachedKey, entry] of contextCache) {
      if (entry.expiresAt <= now || contextCache.size > MAX_CONTEXT_CACHE_ENTRIES) {
        contextCache.delete(cachedKey);
      }
    }
  }

  return value;
}
