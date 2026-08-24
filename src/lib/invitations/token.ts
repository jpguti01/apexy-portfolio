import { randomBytes, createHmac, timingSafeEqual } from "node:crypto";

function getSecret(): string {
  const s = process.env.INVITATION_SECRET;
  if (!s || s.length < 16) {
    throw new Error("INVITATION_SECRET env var missing or too short (min 16 chars)");
  }
  return s;
}

/** Gera novo token. Retorna `raw` (vai pra URL) e `hash` (vai pro DB). */
export function generateInviteToken(): { raw: string; hash: string } {
  const raw = randomBytes(32).toString("base64url");
  return { raw, hash: hashToken(raw) };
}

/** HMAC-SHA256 do token com secret do servidor. Determinístico. */
export function hashToken(raw: string): string {
  return createHmac("sha256", getSecret()).update(raw).digest("hex");
}

/** Valida token raw vindo da URL contra um hash do DB. Constant-time. */
export function verifyToken(raw: string, expectedHash: string): boolean {
  if (!raw || !expectedHash) return false;
  const computed = hashToken(raw);
  if (computed.length !== expectedHash.length) return false;
  return timingSafeEqual(
    Buffer.from(computed, "hex"),
    Buffer.from(expectedHash, "hex"),
  );
}
