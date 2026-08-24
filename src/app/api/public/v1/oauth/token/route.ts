import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { asConnectClient, type ConnectAppRow } from "@/lib/connect/database-extensions";
import { generateAccessToken, generateRefreshToken, hashConnectSecret, verifyConnectSecret } from "@/lib/connect/crypto";

const TokenSchema = z.object({
  grant_type: z.enum(["authorization_code", "refresh_token"]),
  client_id: z.string().optional(),
  client_secret: z.string().optional(),
  code: z.string().optional(),
  redirect_uri: z.string().url().optional(),
  code_verifier: z.string().optional(),
  refresh_token: z.string().optional(),
});

export async function POST(req: NextRequest) {
  let body: z.infer<typeof TokenSchema>;
  try {
    body = TokenSchema.parse(await req.json());
  } catch (error) {
    return NextResponse.json({ error: "invalid_request", detail: error instanceof Error ? error.message : undefined }, { status: 400 });
  }

  const clientAuth = parseClientAuth(req, body);
  if (!clientAuth.client_id || !clientAuth.client_secret) {
    return NextResponse.json({ error: "invalid_client" }, { status: 401 });
  }

  const admin = asConnectClient(createAdminClient());
  const { data: appRaw, error: appError } = await admin
    .from("connect_apps")
    .select("*")
    .eq("client_id", clientAuth.client_id)
    .is("revoked_at", null)
    .maybeSingle();

  if (appError) return NextResponse.json({ error: "server_error" }, { status: 500 });
  const app = appRaw as ConnectAppRow | null;
  if (!app || !verifyConnectSecret(clientAuth.client_secret, app.client_secret_hash)) {
    return NextResponse.json({ error: "invalid_client" }, { status: 401 });
  }
  if (app.status === "revoked" || app.status === "suspended") {
    return NextResponse.json({ error: "app_not_active" }, { status: 403 });
  }

  if (body.grant_type === "authorization_code") {
    return exchangeAuthorizationCode(admin, app, body);
  }
  return exchangeRefreshToken(admin, app, body);
}

async function exchangeAuthorizationCode(
  admin: ReturnType<typeof asConnectClient>,
  app: ConnectAppRow,
  body: z.infer<typeof TokenSchema>,
) {
  if (!body.code || !body.redirect_uri) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  const codeHash = hashConnectSecret(body.code);
  const { data: codeRow, error } = await admin
    .from("connect_authorization_codes")
    .select("*")
    .eq("code_hash", codeHash)
    .eq("app_id", app.id)
    .is("consumed_at", null)
    .maybeSingle();

  if (error) return NextResponse.json({ error: "server_error" }, { status: 500 });
  if (!codeRow) return NextResponse.json({ error: "invalid_grant" }, { status: 400 });
  if (new Date(codeRow.expires_at).getTime() <= Date.now()) {
    return NextResponse.json({ error: "expired_grant" }, { status: 400 });
  }
  if (codeRow.redirect_uri !== body.redirect_uri) {
    return NextResponse.json({ error: "redirect_uri_mismatch" }, { status: 400 });
  }
  if (codeRow.code_challenge && !verifyPkce(body.code_verifier, codeRow.code_challenge, codeRow.code_challenge_method)) {
    return NextResponse.json({ error: "invalid_code_verifier" }, { status: 400 });
  }

  await admin
    .from("connect_authorization_codes")
    .update({ consumed_at: new Date().toISOString() })
    .eq("id", codeRow.id);

  const { data: consent } = await admin
    .from("connect_consents")
    .select("id")
    .eq("app_id", app.id)
    .eq("patient_id", codeRow.patient_id)
    .eq("status", "active")
    .maybeSingle();

  const tokens = await issueTokens(admin, {
    appId: app.id,
    patientId: codeRow.patient_id,
    consentId: consent?.id ?? null,
    scopes: codeRow.scopes,
  });
  return tokenResponse(tokens);
}

async function exchangeRefreshToken(
  admin: ReturnType<typeof asConnectClient>,
  app: ConnectAppRow,
  body: z.infer<typeof TokenSchema>,
) {
  if (!body.refresh_token) return NextResponse.json({ error: "invalid_request" }, { status: 400 });

  const refreshHash = hashConnectSecret(body.refresh_token);
  const { data: refreshRow, error } = await admin
    .from("connect_refresh_tokens")
    .select("*")
    .eq("token_hash", refreshHash)
    .eq("app_id", app.id)
    .is("revoked_at", null)
    .maybeSingle();

  if (error) return NextResponse.json({ error: "server_error" }, { status: 500 });
  if (!refreshRow) return NextResponse.json({ error: "invalid_grant" }, { status: 400 });
  if (refreshRow.used_at || new Date(refreshRow.expires_at).getTime() <= Date.now()) {
    return NextResponse.json({ error: "invalid_grant" }, { status: 400 });
  }

  const { data: consent } = await admin
    .from("connect_consents")
    .select("id, status, revoked_at")
    .eq("id", refreshRow.consent_id)
    .maybeSingle();
  if (!consent || consent.status !== "active" || consent.revoked_at) {
    return NextResponse.json({ error: "consent_revoked" }, { status: 403 });
  }

  await admin
    .from("connect_refresh_tokens")
    .update({ used_at: new Date().toISOString(), revoked_at: new Date().toISOString() })
    .eq("id", refreshRow.id);

  const tokens = await issueTokens(admin, {
    appId: app.id,
    patientId: refreshRow.patient_id,
    consentId: refreshRow.consent_id,
    scopes: refreshRow.scopes,
  });
  return tokenResponse(tokens);
}

async function issueTokens(
  admin: ReturnType<typeof asConnectClient>,
  params: { appId: string; patientId: string; consentId: string | null; scopes: string[] },
) {
  const access = generateAccessToken();
  const refresh = generateRefreshToken();
  const accessExpiresAt = new Date(Date.now() + 24 * 60 * 60_000).toISOString();
  const refreshExpiresAt = new Date(Date.now() + 90 * 24 * 60 * 60_000).toISOString();

  const [{ error: accessError }, { error: refreshError }] = await Promise.all([
    admin.from("connect_access_tokens").insert({
      token_hash: access.hash,
      token_prefix: access.prefix,
      app_id: params.appId,
      patient_id: params.patientId,
      consent_id: params.consentId,
      scopes: params.scopes,
      expires_at: accessExpiresAt,
    }),
    admin.from("connect_refresh_tokens").insert({
      token_hash: refresh.hash,
      token_prefix: refresh.prefix,
      app_id: params.appId,
      patient_id: params.patientId,
      consent_id: params.consentId,
      scopes: params.scopes,
      expires_at: refreshExpiresAt,
    }),
  ]);

  if (accessError || refreshError) {
    throw new Error(accessError?.message ?? refreshError?.message ?? "token_issue_failed");
  }

  return {
    accessToken: access.raw,
    refreshToken: refresh.raw,
    scope: params.scopes.join(" "),
    expiresIn: 24 * 60 * 60,
  };
}

function tokenResponse(tokens: Awaited<ReturnType<typeof issueTokens>>) {
  return NextResponse.json({
    access_token: tokens.accessToken,
    token_type: "Bearer",
    expires_in: tokens.expiresIn,
    refresh_token: tokens.refreshToken,
    scope: tokens.scope,
  });
}

function parseClientAuth(
  req: NextRequest,
  body: z.infer<typeof TokenSchema>,
): { client_id?: string; client_secret?: string } {
  const auth = req.headers.get("authorization");
  if (auth?.startsWith("Basic ")) {
    try {
      const decoded = Buffer.from(auth.slice("Basic ".length), "base64").toString("utf8");
      const [client_id, client_secret] = decoded.split(":");
      return { client_id, client_secret };
    } catch {
      return {};
    }
  }
  return { client_id: body.client_id, client_secret: body.client_secret };
}

function verifyPkce(verifier: string | undefined, challenge: string, method: string | null): boolean {
  if (!verifier) return false;
  if (method === "S256") {
    const digest = createHash("sha256").update(verifier).digest("base64url");
    return digest === challenge;
  }
  return verifier === challenge;
}
