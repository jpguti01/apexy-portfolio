import { describe, expect, it, vi } from "vitest";
import { finalizeSignupProfile, signupInputFromUserMetadata } from "./signup-finalizer";

describe("signup finalizer", () => {
  it("builds patient input from signup metadata", () => {
    const input = signupInputFromUserMetadata({
      id: "user-1",
      user_metadata: {
        account_kind: "user",
        full_name: "Joao Teste",
        cpf: "529.982.247-25",
      },
    });

    expect(input).toMatchObject({
      userId: "user-1",
      role: "patient",
      name: "Joao Teste",
      cpf: "529.982.247-25",
    });
  });

  it("creates the patient row when finalizing a patient signup", async () => {
    const profileUpserts: unknown[] = [];
    const patientInserts: unknown[] = [];

    const supabase = {
      from: vi.fn((table: string) => {
        if (table === "profiles") {
          return {
            upsert: vi.fn((payload: unknown) => {
              profileUpserts.push(payload);
              return {
                select: vi.fn(() => ({
                  single: vi.fn().mockResolvedValue({ data: { id: "profile-1" }, error: null }),
                })),
              };
            }),
          };
        }
        if (table === "doctors") {
          return { delete: vi.fn(() => ({ eq: vi.fn().mockResolvedValue({ error: null }) })) };
        }
        if (table === "patients") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({ maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }) })),
            })),
            insert: vi.fn((payload: unknown) => {
              patientInserts.push(payload);
              return Promise.resolve({ error: null });
            }),
          };
        }
        throw new Error(`unexpected table ${table}`);
      }),
      auth: { admin: { deleteUser: vi.fn() } },
    };

    const result = await finalizeSignupProfile(supabase, {
      userId: "session-user",
      role: "patient",
      name: "Ana",
      cpf: "52998224725",
    });

    expect(result).toEqual({ ok: true, profileId: "profile-1" });
    expect(profileUpserts).toEqual([
      { user_id: "session-user", role: "patient", name: "Ana", cpf: "52998224725" },
    ]);
    expect(patientInserts).toEqual([{ profile_id: "profile-1" }]);
  });

  it("returns duplicate_cpf and rolls back the auth user", async () => {
    const deleteUser = vi.fn().mockResolvedValue({});
    const supabase = {
      from: vi.fn((table: string) => {
        if (table === "profiles") {
          return {
            upsert: vi.fn(() => ({
              select: vi.fn(() => ({
                single: vi.fn().mockResolvedValue({
                  data: null,
                  error: { code: "23505", message: "duplicate key" },
                }),
              })),
            })),
          };
        }
        throw new Error(`unexpected table ${table}`);
      }),
      auth: { admin: { deleteUser } },
    };

    const result = await finalizeSignupProfile(supabase, {
      userId: "dup-user",
      role: "patient",
      name: "Ana",
      cpf: "52998224725",
      rollbackAuthUserOnDuplicateCpf: true,
    });

    expect(result).toMatchObject({ ok: false, status: 409, code: "duplicate_cpf" });
    expect(deleteUser).toHaveBeenCalledWith("dup-user");
  });
});
