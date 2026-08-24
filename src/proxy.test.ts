import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { proxy } from "./proxy";

vi.mock("@/lib/supabase/middleware", () => ({
  updateSession: vi.fn(async () => ({
    user: null,
    supabase: {},
    applyCookies: (response: Response) => response,
  })),
}));

describe("proxy public routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("allows anonymous locale preference updates through to the route handler", async () => {
    const response = await proxy(
      new NextRequest("http://localhost/api/locale", {
        method: "POST",
        headers: { "content-type": "application/json" },
      }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("allows the PWA service worker without redirect", async () => {
    const response = await proxy(new NextRequest("http://localhost/sw.js"));

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("protects the medical workspace from anonymous access", async () => {
    const response = await proxy(new NextRequest("http://localhost/medico"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost/login");
  });
});
