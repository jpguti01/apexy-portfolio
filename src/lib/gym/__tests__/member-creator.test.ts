import { describe, it, expect } from "vitest";
import { buildShadowProfilePayload, buildPatientPayload, buildGymMemberPayload } from "../member-creator";
import type { ParsedMemberRow } from "../csv-parser";

const ROW: ParsedMemberRow = {
  name: "Maria Silva",
  phone: "5511998765432",
  email: "maria@example.com",
  birthDate: "1990-05-12",
  status: "active",
  joinedAt: "2024-01-15",
};

describe("buildShadowProfilePayload", () => {
  it("creates profile with role=patient, user_id=null, claim_status=unclaimed", () => {
    const payload = buildShadowProfilePayload(ROW);
    expect(payload.role).toBe("patient");
    expect(payload.user_id).toBeNull();
    expect((payload as Record<string, unknown>).claim_status).toBe("unclaimed");
    expect(payload.name).toBe("Maria Silva");
    expect(payload.phone).toBe("5511998765432");
    expect((payload as Record<string, unknown>).email).toBeUndefined(); // email intentionally not on profile
  });
});

describe("buildPatientPayload", () => {
  it("links to profile and stores birth_date", () => {
    const payload = buildPatientPayload(ROW, "profile-123");
    expect(payload.profile_id).toBe("profile-123");
    expect(payload.birth_date).toBe("1990-05-12");
  });

  it("handles null birth_date", () => {
    const payload = buildPatientPayload({ ...ROW, birthDate: null }, "profile-123");
    expect(payload.birth_date).toBeNull();
  });
});

describe("buildGymMemberPayload", () => {
  it("creates gym_member linking gym + patient with source=csv_import", () => {
    const payload = buildGymMemberPayload(ROW, "gym-abc", "patient-456");
    expect(payload.gym_id).toBe("gym-abc");
    expect(payload.patient_id).toBe("patient-456");
    expect(payload.source).toBe("csv_import");
    expect(payload.status).toBe("active");
    expect(payload.joined_at).toBe("2024-01-15");
  });
});
