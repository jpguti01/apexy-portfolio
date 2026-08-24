import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { asConnectClient, type ConnectSupabaseClient, type ConnectTokenRow } from "./database-extensions";
import { hashConnectSecret, requestFingerprint } from "./crypto";
import { hasScopes, type ConnectScope } from "./scopes";

export interface ConnectAuthContext {
  admin: ConnectSupabaseClient;
  token: ConnectTokenRow;
  app: {
    id: string;
    name: string;
    client_id: string;
  };
  patientId: string;
  scopes: string[];
}

export type ConnectAuthResult =
  | { ok: true; ctx: ConnectAuthContext }
  | { ok: false; response: NextResponse };

export function bearerToken(req: Request): string | null {
  const auth = req.headers.get("authorization");
  if (!auth) return null;
  const match = auth.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() ?? null;
}

export async function authenticateConnectRequest(
  req: Request,
  requiredScopes: ConnectScope[],
): Promise<ConnectAuthResult> {
  const rawToken = bearerToken(req);
  if (!rawToken) {
    return { ok: false, response: errorResponse("missing_bearer_token", 401) };
  }

  const tokenHash = hashConnectSecret(rawToken);
  const admin = asConnectClient(createAdminClient());

  const { data, error } = await admin
    .from("connect_access_tokens")
    .select("*, connect_apps(id, name, client_id, status, revoked_at), connect_consents(id, status, revoked_at)")
    .eq("token_hash", tokenHash)
    .is("revoked_at", null)
    .maybeSingle();

  if (error) {
    console.error("[connect] token lookup failed", error);
    return { ok: false, response: errorResponse("internal", 500) };
  }

  const token = data as ConnectTokenRow | null;
  if (!token) {
    return { ok: false, response: errorResponse("invalid_token", 401) };
  }

  if (new Date(token.expires_at).getTime() <= Date.now()) {
    return { ok: false, response: errorResponse("token_expired", 401) };
  }

  const app = token.connect_apps;
  if (!app || app.revoked_at || app.status === "revoked" || app.status === "suspended") {
    return { ok: false, response: errorResponse("app_not_active", 403) };
  }

  const consent = token.connect_consents;
  if (consent && (consent.status !== "active" || consent.revoked_at)) {
    return { ok: false, response: errorResponse("consent_revoked", 403) };
  }

  if (!hasScopes(token.scopes, requiredScopes)) {
    return { ok: false, response: errorResponse("insufficient_scope", 403) };
  }

  const rate = await consumeConnectRateLimit(admin, {
    scope: requiredScopes.join(",") || "connect",
    fingerprint: requestFingerprint([token.app_id, token.patient_id, tokenHash.slice(0, 24)]),
  });
  if (!rate.allowed) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "rate_limited", retry_after_seconds: rate.retry_after_seconds },
        {
          status: 429,
          headers: {
            "Retry-After": String(rate.retry_after_seconds),
            "X-RateLimit-Remaining": String(rate.remaining),
          },
        },
      ),
    };
  }

  void admin
    .from("connect_access_tokens")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", token.id)
    .then(() => undefined);

  if (token.consent_id) {
    void admin
      .from("connect_consents")
      .update({ last_used_at: new Date().toISOString() })
      .eq("id", token.consent_id)
      .then(() => undefined);
  }

  return {
    ok: true,
    ctx: {
      admin,
      token,
      app: {
        id: app.id,
        name: app.name,
        client_id: app.client_id,
      },
      patientId: token.patient_id,
      scopes: token.scopes,
    },
  };
}

export async function auditConnectRequest(params: {
  ctx?: ConnectAuthContext;
  method: string;
  path: string;
  scope?: string;
  statusCode: number;
  idempotencyKey?: string | null;
  requestHash?: string | null;
  error?: string | null;
}): Promise<void> {
  const admin = params.ctx?.admin ?? asConnectClient(createAdminClient());
  await admin.from("connect_api_audit_logs").insert({
    app_id: params.ctx?.app.id ?? null,
    patient_id: params.ctx?.patientId ?? null,
    access_token_id: params.ctx?.token.id ?? null,
    method: params.method,
    path: params.path,
    scope: params.scope ?? null,
    status_code: params.statusCode,
    idempotency_key: params.idempotencyKey ?? null,
    request_hash: params.requestHash ?? null,
    error: params.error ?? null,
  });
}

async function consumeConnectRateLimit(
  admin: ConnectSupabaseClient,
  params: { scope: string; fingerprint: string },
): Promise<{ allowed: boolean; remaining: number; retry_after_seconds: number }> {
  const { data, error } = await admin.rpc("consume_api_rate_limit", {
    p_scope: `connect:${params.scope}`,
    p_fingerprint_hash: params.fingerprint,
    p_limit: 600,
    p_window_seconds: 60,
  });
  if (error) {
    console.error("[connect] rate-limit failed", error);
    return { allowed: true, remaining: 0, retry_after_seconds: 1 };
  }
  const row = Array.isArray(data) ? data[0] : data;
  return {
    allowed: Boolean(row?.allowed ?? true),
    remaining: Number(row?.remaining ?? 0),
    retry_after_seconds: Number(row?.retry_after_seconds ?? 1),
  };
}

export function errorResponse(error: string, status: number): NextResponse {
  return NextResponse.json({ error }, { status });
}
