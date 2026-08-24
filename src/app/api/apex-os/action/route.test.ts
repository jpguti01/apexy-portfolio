import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

vi.mock("@/lib/auth/require", () => ({
  requireRoleApi: vi.fn(),
}));

import { requireRoleApi } from "@/lib/auth/require";

const AUTH_OK = {
  ok: true,
  ctx: {
    profile: {
      id: "profile-1",
      name: "Dra. Marina Silva",
      role: "doctor",
      locale: "pt-BR",
      avatar_url: null,
      tutorial_completed_at: null,
    },
    userId: "user-1",
  },
} as const;

function jsonReq(body: unknown) {
  return new Request("http://localhost/api/apex-os/action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/apex-os/action", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("requires a doctor or admin session", async () => {
    vi.mocked(requireRoleApi).mockResolvedValue({ ok: false, status: 401 });

    const res = await POST(jsonReq({ module: "vision", action: "vision_approve" }));

    expect(res.status).toBe(401);
  });

  it("rejects actions sent to the wrong module", async () => {
    vi.mocked(requireRoleApi).mockResolvedValue(AUTH_OK);

    const res = await POST(jsonReq({ module: "vision", action: "squad_start_live" }));
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toBe("action_module_mismatch");
    expect(body.expectedModule).toBe("squad");
  });

  it("returns an operational event for a valid action", async () => {
    vi.mocked(requireRoleApi).mockResolvedValue(AUTH_OK);

    const res = await POST(
      jsonReq({
        module: "whisper",
        action: "whisper_test_line",
        patientName: "Ana Carolina",
        context: "fala de teste",
      }),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.event).toMatchObject({
      module: "whisper",
      action: "whisper_test_line",
      patientName: "Ana Carolina",
      reviewer: "Dra. Marina Silva",
      context: "fala de teste",
    });
  });
});
