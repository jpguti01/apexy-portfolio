import crypto from "node:crypto";

/**
 * Public key global do AbacatePay usada pra assinar webhooks via HMAC-SHA256.
 * Doc: https://docs.abacatepay.com/pages/webhooks
 *
 * É a mesma chave pra todas as contas AbacatePay — atua como secret compartilhado
 * pro HMAC. O nome "PUBLIC_KEY" é da própria doc deles, embora HMAC seja simétrico.
 *
 * Override via env var ABACATEPAY_PUBLIC_KEY: permite rotação sem deploy
 * de código (mitigação A3.1 do review). Fallback para o valor publicado
 * na doc oficial se a env var não estiver setada.
 */
const ABACATEPAY_PUBLIC_KEY_DEFAULT =
  "t9dXRhHHo3yDEj5pVDYz0frf7q6bMKyMRmxxCPIPp3RCplBfXRxqlC6ZpiWmOqj4L63qEaeUOtrCI8P0VMUgo6iIga2ri9ogaHFs0WIIywSMg0q7RmBfybe1E5XJcfC4IW3alNqym0tXoAKkzvfEjZxV6bE0oG2zJrNNYmUCKZyV0KZ3JS8Votf9EAWWYdiDkMkpbMdPggfh1EqHlVkMiTady6jOR3hyzGEHrIz2Ret0xHKMbiqkr9HS1JhNHDX9";

const ABACATEPAY_PUBLIC_KEY =
  process.env.ABACATEPAY_PUBLIC_KEY ?? ABACATEPAY_PUBLIC_KEY_DEFAULT;

/**
 * Verifica assinatura HMAC-SHA256 (base64) do header X-Webhook-Signature.
 * Compara com timingSafeEqual pra resistir a timing attacks.
 *
 * AbacatePay tem 2 esquemas dependendo da versão do webhook:
 *   - v1: HMAC com PUBLIC_KEY global (mesma pra todas as contas)
 *   - v2: HMAC com Webhook Secret per-merchant (mesmo valor do query ?webhookSecret=)
 *
 * Tentamos os dois — se qualquer um bater, aceita. Cobre signups antigos
 * em v1 e novos em v2 sem precisar config separada.
 *
 * Sempre BASE64 (não hex) no header.
 *
 * @param payload Raw request body (string, exatamente como recebido)
 * @param signature Valor do header X-Webhook-Signature (base64)
 * @param _secretOverride (opcional) Override da public key — uso interno em testes.
 */
export function verifySignature(
  payload: string,
  signature: string,
  _secretOverride?: string,
): boolean {
  if (!signature) return false;

  const keysToTry = _secretOverride
    ? [_secretOverride]
    : [
        ABACATEPAY_PUBLIC_KEY, // v1 (global)
        process.env.ABACATEPAY_WEBHOOK_SECRET ?? "", // v2 (per-merchant)
      ].filter((k) => k.length > 0);

  for (const key of keysToTry) {
    const expected = crypto
      .createHmac("sha256", key)
      .update(Buffer.from(payload, "utf8"))
      .digest("base64");
    const a = Buffer.from(expected);
    const b = Buffer.from(signature);
    if (a.length !== b.length) continue;
    try {
      if (crypto.timingSafeEqual(a, b)) return true;
    } catch {
      // continue tentando outras keys
    }
  }

  return false;
}
