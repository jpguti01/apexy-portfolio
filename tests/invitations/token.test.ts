import { describe, it, expect, beforeAll } from "vitest";
import { generateInviteToken, hashToken, verifyToken } from "@/lib/invitations/token";

beforeAll(() => {
  process.env.INVITATION_SECRET = "test-secret-for-tokens-only-min16chars";
});

describe("invitation tokens", () => {
  it("generates a 256-bit base64url token + hex hash", () => {
    const { raw, hash } = generateInviteToken();
    expect(raw).toMatch(/^[A-Za-z0-9_-]+$/);
    // 32 bytes em base64url ≈ 43 chars
    expect(raw.length).toBeGreaterThanOrEqual(43);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
  });

  it("hashes deterministically", () => {
    const h1 = hashToken("known-value");
    const h2 = hashToken("known-value");
    expect(h1).toEqual(h2);
  });

  it("hashes differently for different secrets", () => {
    const original = process.env.INVITATION_SECRET;
    process.env.INVITATION_SECRET = "secret-a-min-16-chars-needed";
    const a = hashToken("token");
    process.env.INVITATION_SECRET = "secret-b-min-16-chars-needed";
    const b = hashToken("token");
    expect(a).not.toEqual(b);
    process.env.INVITATION_SECRET = original;
  });

  it("verifyToken returns true for matching", () => {
    const { raw, hash } = generateInviteToken();
    expect(verifyToken(raw, hash)).toBe(true);
  });

  it("verifyToken returns false for tampered raw", () => {
    const { raw, hash } = generateInviteToken();
    expect(verifyToken(raw + "x", hash)).toBe(false);
  });

  it("verifyToken returns false for tampered hash", () => {
    const { raw, hash } = generateInviteToken();
    // Flip the last hex char to guarantee a different value (avoids no-op
    // when it already is "0" — which made this test flaky ~6% of the time).
    const last = hash[hash.length - 1];
    const flipped = last === "f" ? "0" : "f";
    expect(verifyToken(raw, hash.slice(0, -1) + flipped)).toBe(false);
  });

  it("verifyToken returns false for empty inputs", () => {
    expect(verifyToken("", "")).toBe(false);
    expect(verifyToken("foo", "")).toBe(false);
    expect(verifyToken("", "abc")).toBe(false);
  });

  it("getSecret throws if INVITATION_SECRET unset or too short", () => {
    const original = process.env.INVITATION_SECRET;
    delete process.env.INVITATION_SECRET;
    expect(() => hashToken("anything")).toThrow();
    process.env.INVITATION_SECRET = "short";
    expect(() => hashToken("anything")).toThrow();
    process.env.INVITATION_SECRET = original;
  });
});
