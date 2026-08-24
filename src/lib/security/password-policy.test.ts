import { afterEach, describe, expect, it, vi } from "vitest";
import { checkPasswordPolicy } from "./password-policy";

describe("password policy", () => {
  afterEach(() => vi.restoreAllMocks());

  it("rejects short and low-diversity passwords before network access", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    await expect(checkPasswordPolicy("Short1!")).resolves.toMatchObject({ code: "password_too_short" });
    await expect(checkPasswordPolicy("alllowercasepassword")).resolves.toMatchObject({ code: "password_too_simple" });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects a matching Pwned Passwords suffix", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
      const prefix = String(url).split("/").at(-1);
      expect(prefix).toHaveLength(5);
      const { createHash } = await import("node:crypto");
      const suffix = createHash("sha1").update("SecureEnough1!").digest("hex").toUpperCase().slice(5);
      return new Response(`${suffix}:42\n00000000000000000000000000000000000:0`);
    });

    await expect(checkPasswordPolicy("SecureEnough1!")).resolves.toEqual({
      ok: false,
      code: "password_compromised",
      breachCount: 42,
    });
  });

  it("keeps the local policy available during a range-service outage", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
    await expect(checkPasswordPolicy("UniqueEnough1!")).resolves.toEqual({
      ok: true,
      breachCheckUnavailable: true,
    });
  });
});
