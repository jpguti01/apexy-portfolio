export function resolveSafeRedirectPath(
  rawNext: string | null | undefined,
  origin: string,
  depth = 0,
): string {
  if (depth > 2) return "/";

  const next = rawNext?.trim();
  if (!next) return "/";

  try {
    const url = new URL(next, origin);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "/";
    if (url.pathname === "/auth/confirm") {
      return resolveSafeRedirectPath(url.searchParams.get("next"), origin, depth + 1);
    }
    return `${url.pathname}${url.search}${url.hash}` || "/";
  } catch {
    return "/";
  }
}

export const resolveAuthRedirectPath = resolveSafeRedirectPath;
export const resolveConfirmRedirectPath = resolveSafeRedirectPath;
