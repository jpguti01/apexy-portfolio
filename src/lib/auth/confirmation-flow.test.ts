import { describe, expect, it, vi } from "vitest";
import {
  buildConfirmationCompletionPath,
  createConfirmationFlowId,
  isAuthConfirmationEvent,
  isPendingConfirmation,
  safeAuthNext,
} from "./confirmation-flow";

describe("email confirmation flow", () => {
  it("keeps internal destinations and rejects external redirects", () => {
    expect(safeAuthNext("/signup-pro?step=2")).toBe("/signup-pro?step=2");
    expect(safeAuthNext("https://evil.example/path")).toBe("/");
    expect(safeAuthNext("//evil.example/path")).toBe("/");
    expect(safeAuthNext("/auth/confirmed?next=/dashboard")).toBe("/");
  });

  it("builds a correlated completion callback", () => {
    const path = buildConfirmationCompletionPath("/signup-pro", "flow-12345678");
    const url = new URL(path, "https://apexy.app");
    expect(url.pathname).toBe("/auth/confirmed");
    expect(url.searchParams.get("next")).toBe("/signup-pro");
    expect(url.searchParams.get("flow")).toBe("flow-12345678");
  });

  it("accepts only recent pending confirmations", () => {
    const now = Date.now();
    const pending = {
      flowId: "flow-12345678",
      next: "/",
      email: "ana@example.com",
      kind: "user" as const,
      createdAt: now - 1_000,
    };
    expect(isPendingConfirmation(pending, now)).toBe(true);
    expect(isPendingConfirmation({ ...pending, createdAt: now - 25 * 60 * 60 * 1000 }, now)).toBe(false);
  });

  it("validates cross-tab events", () => {
    expect(
      isAuthConfirmationEvent({
        type: "confirmed",
        flowId: "flow-12345678",
        next: "/",
        confirmedAt: Date.now(),
      }),
    ).toBe(true);
    expect(isAuthConfirmationEvent({ type: "failed" })).toBe(false);
  });

  it("uses randomUUID when available", () => {
    const spy = vi.spyOn(crypto, "randomUUID").mockReturnValue("00000000-0000-4000-8000-000000000000");
    expect(createConfirmationFlowId()).toBe("00000000-0000-4000-8000-000000000000");
    spy.mockRestore();
  });
});
