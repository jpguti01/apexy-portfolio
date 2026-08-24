import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUserApi } from "@/lib/auth/require";
import { createAdminClient } from "@/lib/supabase/server";
import { getDoctorIdFromProfile } from "@/lib/rewards";
import { asConnectClient } from "@/lib/connect/database-extensions";
import { generateClientSecret } from "@/lib/connect/crypto";
import { CONNECT_SCOPE_VALUES, parseScopes } from "@/lib/connect/scopes";

const CreateAppSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional().nullable(),
  website_url: z.string().trim().url().optional().nullable(),
  support_email: z.string().trim().email().optional().nullable(),
  redirect_uris: z.array(z.string().trim().min(8).max(500)).min(1).max(10),
  scopes: z.array(z.string()).optional(),
});

export async function GET() {
  const auth = await requireUserApi();
  if (!auth.ok) return NextResponse.json({ error: "unauthorized" }, { status: auth.status });

  const admin = asConnectClient(createAdminClient());
  const { data, error } = await admin
    .from("connect_apps")
    .select("id, name, description, website_url, support_email, client_id, client_secret_prefix, allowed_scopes, status, production_enabled, created_at, revoked_at, connect_app_redirect_uris(id, redirect_uri)")
    .eq("owner_profile_id", auth.ctx.profile.id)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ apps: data ?? [] });
}

export async function POST(req: NextRequest) {
  const auth = await requireUserApi();
  if (!auth.ok) return NextResponse.json({ error: "unauthorized" }, { status: auth.status });

  let body: z.infer<typeof CreateAppSchema>;
  try {
    body = CreateAppSchema.parse(await req.json());
  } catch (error) {
    return NextResponse.json({ error: "invalid_payload", detail: error instanceof Error ? error.message : undefined }, { status: 400 });
  }

  const invalidRedirect = body.redirect_uris.find((uri) => !isAllowedRedirectUri(uri));
  if (invalidRedirect) {
    return NextResponse.json({ error: "invalid_redirect_uri", detail: invalidRedirect }, { status: 400 });
  }

  const scopes = parseScopes(body.scopes?.length ? body.scopes : CONNECT_SCOPE_VALUES);
  if (scopes.length === 0) {
    return NextResponse.json({ error: "invalid_scopes" }, { status: 400 });
  }

  const rawAdmin = createAdminClient();
  const admin = asConnectClient(rawAdmin);
  const doctorId = await getDoctorIdFromProfile(rawAdmin, auth.ctx.profile.id);
  const secret = generateClientSecret();

  const { data: app, error } = await admin
    .from("connect_apps")
    .insert({
      owner_profile_id: auth.ctx.profile.id,
      owner_doctor_id: doctorId,
      name: body.name,
      description: body.description ?? null,
      website_url: body.website_url ?? null,
      support_email: body.support_email ?? null,
      client_secret_hash: secret.hash,
      client_secret_prefix: secret.prefix,
      allowed_scopes: scopes,
      status: "sandbox",
      production_enabled: false,
    })
    .select("id, name, client_id, client_secret_prefix, allowed_scopes, status, created_at")
    .single();

  if (error || !app) {
    return NextResponse.json({ error: error?.message ?? "app_create_failed" }, { status: 500 });
  }

  const { error: redirectError } = await admin.from("connect_app_redirect_uris").insert(
    body.redirect_uris.map((redirect_uri) => ({
      app_id: app.id,
      redirect_uri,
    })),
  );

  if (redirectError) {
    await admin.from("connect_apps").delete().eq("id", app.id);
    return NextResponse.json({ error: redirectError.message }, { status: 500 });
  }

  return NextResponse.json({
    app,
    client_secret: secret.raw,
    warning: "Mostre esse client_secret uma unica vez. Salve em um cofre seguro.",
  });
}

function isAllowedRedirectUri(raw: string): boolean {
  try {
    const url = new URL(raw);
    if (url.protocol === "https:") return true;
    if (url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname)) return true;
    return false;
  } catch {
    return false;
  }
}
