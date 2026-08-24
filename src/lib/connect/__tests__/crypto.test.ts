import { describe, expect, it } from "vitest";
import {
  generateAccessToken,
  generateAuthorizationCode,
  generateClientSecret,
  generateRefreshToken,
  hashConnectSecret,
  verifyConnectSecret,
} from "../crypto";

describe("connect crypto", () => {
  it("hashes and verifies secrets without storing the raw value", () => {
    const secret = generateClientSecret();

    expect(secret.raw).toMatch(/^apx_sk_/);
    expect(secret.hash).not.toContain(secret.raw);
    expect(secret.raw.startsWith(secret.prefix)).toBe(true);
    expect(verifyConnectSecret(secret.raw, secret.hash)).toBe(true);
    expect(verifyConnectSecret(secret.raw + "x", secret.hash)).toBe(false);
  });

  it("uses stable sha256 hashes for token lookup", () => {
    expect(hashConnectSecret("apx_at_example")).toMatch(/^[a-f0-9]{64}$/);
    expect(hashConnectSecret("same")).toBe(hashConnectSecret("same"));
    expect(hashConnectSecret("same")).not.toBe(hashConnectSecret("other"));
  });

  it("generates namespaced oauth artifacts", () => {
    expect(generateAuthorizationCode().raw).toMatch(/^apx_code_/);
    expect(generateAccessToken().raw).toMatch(/^apx_at_/);
    expect(generateRefreshToken().raw).toMatch(/^apx_rt_/);
  });
});
