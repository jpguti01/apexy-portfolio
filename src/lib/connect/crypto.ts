import { createHash, randomBytes, timingSafeEqual } from "crypto";

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function hashConnectSecret(value: string): string {
  return sha256(value);
}

export function verifyConnectSecret(raw: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashConnectSecret(raw), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function generateClientSecret(): { raw: string; prefix: string; hash: string } {
  const prefix = `apx_sk_${randomBytes(4).toString("hex")}`;
  const secret = randomBytes(24).toString("hex");
  const raw = `${prefix}_${secret}`;
  return { raw, prefix, hash: hashConnectSecret(raw) };
}

export function generateAuthorizationCode(): { raw: string; hash: string } {
  const raw = `apx_code_${randomBytes(32).toString("base64url")}`;
  return { raw, hash: hashConnectSecret(raw) };
}

export function generateAccessToken(): { raw: string; prefix: string; hash: string } {
  const prefix = `apx_at_${randomBytes(4).toString("hex")}`;
  const raw = `${prefix}_${randomBytes(32).toString("base64url")}`;
  return { raw, prefix, hash: hashConnectSecret(raw) };
}

export function generateRefreshToken(): { raw: string; prefix: string; hash: string } {
  const prefix = `apx_rt_${randomBytes(4).toString("hex")}`;
  const raw = `${prefix}_${randomBytes(40).toString("base64url")}`;
  return { raw, prefix, hash: hashConnectSecret(raw) };
}

export function requestFingerprint(parts: Array<string | null | undefined>): string {
  return sha256(parts.filter(Boolean).join(":"));
}
