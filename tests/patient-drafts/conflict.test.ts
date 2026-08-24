import { describe, it, expect, vi } from "vitest";
import { checkCpfConflict } from "@/lib/patient-drafts/conflict";

type Row = { id: string; user_id: string | null; created_by_doctor_id: string | null };

function mockSupabase(row: Row | null) {
  return {
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          maybeSingle: vi.fn().mockResolvedValue({ data: row, error: null }),
        }),
      }),
    }),
  };
}

function mockSupabaseError(message: string) {
  return {
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          maybeSingle: vi.fn().mockResolvedValue({ data: null, error: { message } }),
        }),
      }),
    }),
  };
}

describe("CPF conflict detection", () => {
  it("returns 'none' when no row exists", async () => {
    const supabase = mockSupabase(null);
     
    const result = await checkCpfConflict(supabase as any, "11111111111", "doctor-1");
    expect(result.kind).toBe("none");
  });

  it("returns 'already_active' when CPF is on a claimed profile", async () => {
    const supabase = mockSupabase({ id: "p1", user_id: "u1", created_by_doctor_id: null });
     
    const result = await checkCpfConflict(supabase as any, "11111111111", "doctor-1");
    expect(result.kind).toBe("already_active");
  });

  it("returns 'drafted_by_other' when unclaimed by another doctor", async () => {
    const supabase = mockSupabase({ id: "p1", user_id: null, created_by_doctor_id: "doctor-2" });
     
    const result = await checkCpfConflict(supabase as any, "11111111111", "doctor-1");
    expect(result.kind).toBe("drafted_by_other");
  });

  it("returns 'already_yours' when unclaimed by same doctor", async () => {
    const supabase = mockSupabase({ id: "p1", user_id: null, created_by_doctor_id: "doctor-1" });
     
    const result = await checkCpfConflict(supabase as any, "11111111111", "doctor-1");
    expect(result.kind).toBe("already_yours");
    if (result.kind === "already_yours") {
      expect(result.profileId).toBe("p1");
    }
  });

  it("treats orphan unclaimed (created_by NULL) as 'drafted_by_other' (defensive)", async () => {
    // Edge case: profile is unclaimed but has no created_by_doctor_id.
    // This shouldn't happen via our API, but if it does, we don't claim ownership.
    const supabase = mockSupabase({ id: "p1", user_id: null, created_by_doctor_id: null });
     
    const result = await checkCpfConflict(supabase as any, "11111111111", "doctor-1");
    expect(result.kind).toBe("drafted_by_other");
  });

  it("throws when DB returns error", async () => {
    const supabase = mockSupabaseError("connection lost");
    await expect(
       
      checkCpfConflict(supabase as any, "11111111111", "doctor-1")
    ).rejects.toThrow(/connection lost/);
  });
});
