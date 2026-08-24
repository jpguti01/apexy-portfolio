const INSTAGRAM_HOST = "instagram.com";
const INSTAGRAM_HANDLE_REGEX = /^[A-Za-z0-9._]{1,30}$/;
const RESERVED_PATHS = new Set([
  "accounts",
  "direct",
  "explore",
  "p",
  "reel",
  "stories",
]);

export function normalizeInstagramProfileHandle(raw: string | null | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;

  const extracted = extractHandleFromMaybeUrl(value);
  if (!extracted) return null;

  const handle = extracted.replace(/^@+/, "").trim();
  if (!INSTAGRAM_HANDLE_REGEX.test(handle)) return null;
  if (RESERVED_PATHS.has(handle.toLowerCase())) return null;

  return handle;
}

export function buildInstagramProfileHref(raw: string | null | undefined): string | null {
  const handle = normalizeInstagramProfileHandle(raw);
  return handle ? `https://www.instagram.com/${handle}/` : null;
}

function extractHandleFromMaybeUrl(value: string): string | null {
  const normalizedUrl = normalizeInstagramUrl(value);
  if (!normalizedUrl) return value;

  try {
    const url = new URL(normalizedUrl);
    const host = url.hostname.replace(/^www\./i, "").toLowerCase();
    if (host !== INSTAGRAM_HOST) return null;
    return url.pathname.split("/").filter(Boolean)[0] ?? null;
  } catch {
    return null;
  }
}

function normalizeInstagramUrl(value: string): string | null {
  if (/^https?:\/\//i.test(value)) return value;
  if (/^(www\.)?instagram\.com\//i.test(value)) return `https://${value}`;
  return null;
}
