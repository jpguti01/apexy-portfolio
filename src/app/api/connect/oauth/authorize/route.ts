import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRoleApi } from "@/lib/auth/require";
import { createAdminClient } from "@/lib/supabase/server";
import { asConnectClient, type ConnectAppRow } from "@/lib/connect/database-extensions";
import { generateAuthorizationCode } from "@/lib/connect/crypto";
import { parseScopes } from "@/lib/connect/scopes";

const AuthorizeSchema = z.object({
  client_id: z.string().min(10),
  redirect_uri: z.string().url(),
  scope: z.string().optional(),
  state: z.string().max(500).optional().nullable(),
  code_challenge: z.string().max(300).optional().nullable(),
  code_challenge_method: z.enum(["plain", "S256"]).optional().nullable(),
});

export async function POST(req: NextRequest) {
  const auth = await requireRoleApi(["patient", "admin"]);
  if (!auth.ok) return NextResponse.json({ error: "unauthorized" }, { status: auth.status });

  let body: z.infer<typeof AuthorizeSchema>;
  try {
    body = AuthorizeSchema.parse(await req.json());
  } catch (error) {
    return NextResponse.json({ error: "invalid_payload", detail: error instanceof Error ? error.message : undefined }, { status: 400 });
  }

  const admin = asConnectClient(createAdminClient());
  const { data: appRaw, error: appError } = await admin
    .from("connect_apps")
    .select("*")
    .eq("client_id", body.client_id)
    .is("revoked_at", null)
    .maybeSingle();

  if (appError) return NextResponse.json({ error: appError.message }, { status: 500 });
  const app = appRaw as ConnectAppRow | null;
  if (!app || app.status === "revoked" || app.status === "suspended") {
    return NextResponse.json({ error: "invalid_client" }, { status: 400 });
  }

  const { data: redirectRow } = await admin
    .from("connect_app_redirect_uris")
    .select("id")
    .eq("app_id", app.id)
    .eq("redirect_uri", body.redirect_uri)
    .maybeSingle();
  if (!redirectRow) return NextResponse.json({ error: "redirect_uri_not_allowed" }, { status: 400 });

  const requestedScopes = parseScopes(body.scope ?? "read:profile");
  const scopes = requestedScopes.filter((scope) => app.allowed_scopes.includes(scope));
  if (scopes.length === 0) return NextResponse.json({ error: "invalid_scope" }, { status: 400 });

  const { data: patient } = await admin
    .from("patients")
    .select("id")
    .eq("profile_id", auth.ctx.profile.id)
    .maybeSingle();
  if (!patient) return NextResponse.json({ error: "patient_required" }, { status: 400 });

  const { data: consent, error: consentError } = await admin
    .from("connect_consents")
    .upsert(
      {
        app_id: app.id,
        patient_id: patient.id,
        scopes,
        status: "active",
        revoked_at: null,
        consented_at: new Date().toISOString(),
      },
      { onConflict: "app_id,patient_id" },
    )
    .select("id")
    .single();

  if (consentError || !consent) {
    return NextResponse.json({ error: consentError?.message ?? "consent_failed" }, { status: 500 });
  }

  const code = generateAuthorizationCode();
  const expiresAt = new Date(Date.now() + 10 * 60_000).toISOString();
  const { error: codeError } = await admin.from("connect_authorization_codes").insert({
    code_hash: code.hash,
    app_id: app.id,
    patient_id: patient.id,
    redirect_uri: body.redirect_uri,
    scopes,
    state: body.state ?? null,
    code_challenge: body.code_challenge ?? null,
    code_challenge_method: body.code_challenge_method ?? null,
    expires_at: expiresAt,
  });
  if (codeError) return NextResponse.json({ error: codeError.message }, { status: 500 });

  const redirectUrl = new URL(body.redirect_uri);
  redirectUrl.searchParams.set("code", code.raw);
  if (body.state) redirectUrl.searchParams.set("state", body.state);

  return NextResponse.json({
    redirect_url: redirectUrl.toString(),
    expires_at: expiresAt,
  });
}
