import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

vi.mock("@/lib/auth/require", () => ({
  requireRoleApi: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

import { requireRoleApi } from "@/lib/auth/require";
import { createClient } from "@/lib/supabase/server";

const AUTH_OK = {
  ok: true,
  ctx: {
    userId: "user-1",
    profile: {
      id: "profile-1",
      name: "Dra. Marina Silva",
      role: "doctor",
      locale: "pt-BR",
      avatar_url: null,
      tutorial_completed_at: null,
    },
  },
} as const;

const PATIENT_ID = "11111111-1111-4111-8111-111111111111";

function jsonReq(body: unknown) {
  return new Request("http://localhost/api/lab-exams/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/lab-exams/analyze", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(createClient).mockResolvedValue({
      from: vi.fn(() => ({
        insert: vi.fn().mockResolvedValue({ error: null }),
      })),
    } as never);
  });

  it("requires doctor or admin role", async () => {
    vi.mocked(requireRoleApi).mockResolvedValue({ ok: false, status: 401 });

    const response = await POST(jsonReq({ patient_id: PATIENT_ID, demo: true }));

    expect(response.status).toBe(401);
  });

  it("returns a draft from pasted report text", async () => {
    vi.mocked(requireRoleApi).mockResolvedValue(AUTH_OK);

    const response = await POST(
      jsonReq({
        patient_id: PATIENT_ID,
        raw_text: `
          Laboratório: Sabin
          Data: 11/08/2026
          Observação médica: repetir se alteração persistir.
          Glicose em jejum 102 mg/dL alto
          Ferritina 38 ng/mL normal
        `,
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.draft).toMatchObject({
      exam_date: "2026-08-11",
      lab_name: "Sabin",
      source: "text",
    });
    expect(body.draft.results).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "Glicose em jejum", value: "102", flag: "high" }),
        expect.objectContaining({ name: "Ferritina", value: "38", flag: "ok" }),
      ]),
    );
  });

  it("returns a complete demo draft for demo mode", async () => {
    vi.mocked(requireRoleApi).mockResolvedValue(AUTH_OK);

    const response = await POST(jsonReq({ patient_id: PATIENT_ID, demo: true }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.draft.source).toBe("demo");
    expect(body.draft.results.length).toBeGreaterThanOrEqual(10);
  });

  it("rejects empty analysis requests", async () => {
    vi.mocked(requireRoleApi).mockResolvedValue(AUTH_OK);

    const response = await POST(jsonReq({ patient_id: PATIENT_ID }));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toBe("missing_exam_source");
  });
});
