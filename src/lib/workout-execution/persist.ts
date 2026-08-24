import type { SessionState } from "./types";

const PREFIX = "apex-session-";

export function sessionKey(planId: string): string {
  return `${PREFIX}${planId}`;
}

export function saveSession(planId: string, state: SessionState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(sessionKey(planId), JSON.stringify(state));
  } catch {
    // localStorage cheio ou desativado — falha silenciosamente
  }
}

export function loadSession(planId: string): SessionState | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(sessionKey(planId));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionState;
  } catch {
    return null;
  }
}

export function clearSession(planId: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(sessionKey(planId));
}
