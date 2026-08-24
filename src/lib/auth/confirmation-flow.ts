export const AUTH_CONFIRM_CHANNEL = "apexy-auth-confirm-v1";
export const AUTH_CONFIRM_EVENT_KEY = "apexy:auth-confirmed";
export const PENDING_CONFIRM_KEY = "apexy:pending-email-confirmation";
export const PENDING_CONFIRM_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export type SignupKind = "user" | "doctor";

export type PendingEmailConfirmation = {
  flowId: string;
  next: string;
  email: string;
  kind: SignupKind;
  createdAt: number;
};

export type AuthConfirmationEvent = {
  type: "confirmed";
  flowId: string;
  next: string;
  confirmedAt: number;
};

export function safeAuthNext(raw: string | null | undefined, fallback = "/"): string {
  const value = raw?.trim();
  if (!value || !value.startsWith("/") || value.startsWith("//")) return fallback;

  try {
    const url = new URL(value, "https://apexy.local");
    if (url.origin !== "https://apexy.local") return fallback;
    if (url.pathname === "/auth/confirm" || url.pathname === "/auth/confirmed") {
      return fallback;
    }
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

export function createConfirmationFlowId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function buildConfirmationCompletionPath(next: string, flowId: string): string {
  const params = new URLSearchParams({
    next: safeAuthNext(next),
    flow: flowId,
  });
  return `/auth/confirmed?${params.toString()}`;
}

export function isPendingConfirmation(
  value: unknown,
  now = Date.now(),
): value is PendingEmailConfirmation {
  if (!value || typeof value !== "object") return false;
  const pending = value as Partial<PendingEmailConfirmation>;
  return (
    typeof pending.flowId === "string" &&
    pending.flowId.length >= 8 &&
    typeof pending.next === "string" &&
    typeof pending.email === "string" &&
    (pending.kind === "user" || pending.kind === "doctor") &&
    typeof pending.createdAt === "number" &&
    now - pending.createdAt >= 0 &&
    now - pending.createdAt <= PENDING_CONFIRM_MAX_AGE_MS
  );
}

export function isAuthConfirmationEvent(value: unknown): value is AuthConfirmationEvent {
  if (!value || typeof value !== "object") return false;
  const event = value as Partial<AuthConfirmationEvent>;
  return (
    event.type === "confirmed" &&
    typeof event.flowId === "string" &&
    typeof event.next === "string" &&
    typeof event.confirmedAt === "number"
  );
}
