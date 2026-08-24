import { beforeEach, describe, expect, it, vi } from "vitest";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));

vi.mock("@/lib/supabase/server", () => ({
  createAdminClient: () => ({ rpc }),
}));

import { consumeApiRateLimit, rateLimitResponse } from "./rate-limit";

describe("API rate limiting", () => {
  beforeEach(() => {
    rpc.mockReset();
  });

  it("returns the atomic counter result", async () => {
    rpc.mockResolvedValue({
      data: [{ allowed: true, remaining: 3, retry_after_seconds: 42 }],
      error: null,
    });

    const result = await consumeApiRateLimit(
      new Request("https://apexy.app/api/test", {
        headers: { "x-forwarded-for": "203.0.113.10", "user-agent": "vitest" },
      }),
      { scope: "test", limit: 5, windowSeconds: 60 },
    );

    expect(result).toEqual({ allowed: true, remaining: 3, retryAfterSeconds: 42 });
    expect(rpc).toHaveBeenCalledWith(
      "consume_api_rate_limit",
      expect.objectContaining({
        p_scope: "test",
        p_limit: 5,
        p_window_seconds: 60,
        p_fingerprint_hash: expect.stringMatching(/^[a-f0-9]{64}$/),
      }),
    );
  });

  it("builds a 429 response with a retry hint", async () => {
    const response = rateLimitResponse({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 31,
    });

    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("31");
    await expect(response.json()).resolves.toMatchObject({ error: "rate_limit_exceeded" });
  });

  it("fails closed for costly public endpoints when storage is unavailable", async () => {
    rpc.mockRejectedValue(new Error("database unavailable"));

    const result = await consumeApiRateLimit(new Request("https://apexy.app/api/test"), {
      scope: "test",
      limit: 1,
      windowSeconds: 60,
      failClosed: true,
    });

    expect(result).toMatchObject({ allowed: false, unavailable: true });
    expect(rateLimitResponse(result).status).toBe(503);
  });
});
