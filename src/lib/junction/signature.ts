/**
 * Verificação de assinatura de webhook do Junction (ex-Vital).
 *
 * Junction usa Svix pra assinar webhooks. A verificação confere
 * `svix-id`, `svix-timestamp` e `svix-signature` contra o secret do endpoint.
 *
 * Docs: https://docs.tryvital.io/api-reference/webhooks/securing-webhooks
 */
import { Webhook, WebhookVerificationError } from "svix";
import type { JunctionEventEnvelope } from "./types";

export class JunctionSignatureError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JunctionSignatureError";
  }
}

export interface VerifyParams {
  rawBody: string;
  headers: Headers;
  secret: string;
}

/**
 * Verifica e parseia o body. Retorna o envelope tipado.
 * Lança `JunctionSignatureError` se a assinatura não bater.
 */
export function verifyJunctionSignature(params: VerifyParams): JunctionEventEnvelope {
  const { rawBody, headers, secret } = params;

  if (!secret) {
    throw new JunctionSignatureError("missing_secret");
  }

  const svixHeaders = {
    "svix-id": headers.get("svix-id") ?? "",
    "svix-timestamp": headers.get("svix-timestamp") ?? "",
    "svix-signature": headers.get("svix-signature") ?? "",
  };

  if (!svixHeaders["svix-id"] || !svixHeaders["svix-timestamp"] || !svixHeaders["svix-signature"]) {
    throw new JunctionSignatureError("missing_svix_headers");
  }

  const wh = new Webhook(secret);
  let parsed: unknown;
  try {
    parsed = wh.verify(rawBody, svixHeaders);
  } catch (err) {
    if (err instanceof WebhookVerificationError) {
      throw new JunctionSignatureError(`invalid_signature: ${err.message}`);
    }
    throw err;
  }

  if (!isEnvelope(parsed)) {
    throw new JunctionSignatureError("malformed_envelope");
  }

  return parsed;
}

function isEnvelope(value: unknown): value is JunctionEventEnvelope {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.event_type === "string" &&
    typeof v.user_id === "string" &&
    "data" in v
  );
}
