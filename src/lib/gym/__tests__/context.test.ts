import { describe, it, expect } from "vitest";
import { resolveActiveGymForProfile } from "../context";

type Row = { gym_id: string; staff_role: string; gyms: { id: string; status: string } };

function makeSupabaseMock(rows: Row[]) {
  return {
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => Promise.resolve({ data: rows, error: null }),
        }),
      }),
    }),
  };
}

describe("resolveActiveGymForProfile", () => {
  it("returns null when profile has no gym_staff rows", async () => {
    const supabase = makeSupabaseMock([]);
    const result = await resolveActiveGymForProfile(supabase as never, "profile-1");
    expect(result).toBeNull();
  });

  it("prefers owner row over trainer row", async () => {
    const supabase = makeSupabaseMock([
      { gym_id: "gym-a", staff_role: "trainer", gyms: { id: "gym-a", status: "active" } },
      { gym_id: "gym-b", staff_role: "owner", gyms: { id: "gym-b", status: "active" } },
    ]);
    const result = await resolveActiveGymForProfile(supabase as never, "profile-1");
    expect(result?.gym.id).toBe("gym-b");
    expect(result?.isOwner).toBe(true);
  });
});
