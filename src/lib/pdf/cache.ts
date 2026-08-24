interface CacheEntry { buffer: Buffer; expiresAt: number; }

const CAPACITY = 50;
const TTL_MS = 60 * 60 * 1000; // 1h
const store = new Map<string, CacheEntry>();

export function pdfCacheGet(key: string): Buffer | null {
  const entry = store.get(key);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    store.delete(key);
    return null;
  }
  // touch LRU
  store.delete(key);
  store.set(key, entry);
  return entry.buffer;
}

export function pdfCacheSet(key: string, buffer: Buffer): void {
  if (store.size >= CAPACITY) {
    const firstKey = store.keys().next().value;
    if (firstKey !== undefined) store.delete(firstKey);
  }
  store.set(key, { buffer, expiresAt: Date.now() + TTL_MS });
}

export function pdfCacheKey(planType: 'nutrition' | 'workout', planId: string, updatedAt: string | null): string {
  return `${planType}:${planId}:${updatedAt ?? 'no_ts'}`;
}
