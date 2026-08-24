// src/app/api/junction/link-token/route.ts
//
// Cria/recupera o Junction user do paciente e gera um link_token efêmero
// pro widget de conexão de wearables (Apple Health, Whoop, Oura, Garmin, etc).
//
// Fluxo:
//   1. Pega patient_id do user logado
//   2. Se patients.junction_user_id existe → reusa
//      Senão → chama POST /user no Junction + persiste junction_user_id
//   3. Chama POST /link/token no Junction → retorna { link_token, expires_at }
//   4. Cliente abre o widget Junction com esse token
//
// Auth: Supabase user (paciente)
// Requer env: JUNCTION_API_KEY (sandbox: sk_us_test_*)

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createUser, createLinkToken } from "@/lib/junction/client";
import { FEATURED_WEARABLE_PROVIDERS } from "@/lib/wearables/providers";

export const runtime = "nodejs";
export const maxDuration = 15;

export async function POST(req: NextRequest): Promise<NextResponse> {
  // Feature gate — se a API key não está configurada, mostra mensagem clara
  if (!process.env.JUNCTION_API_KEY) {
    return NextResponse.json(
      {
        error: "junction_not_configured",
        message:
          "Integração com wearables ainda não está disponível. Configure JUNCTION_API_KEY no .env.local pra ativar.",
      },
      { status: 503 },
    );
  }

  const sbAuth = await createClient();
  const { data: { user } } = await sbAuth.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data: profile } = await sbAuth
    .from("profiles")
    .select("id, role")
    .eq("user_id", user.id)
    .single();
  if (!profile) return NextResponse.json({ error: "no_profile" }, { status: 404 });
  if (profile.role !== "patient") {
    return NextResponse.json({ error: "only_patient_can_connect_wearable" }, { status: 403 });
  }

  // Use admin client pra persistir junction_user_id (RLS escrita)
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    return NextResponse.json({ error: "missing_supabase_env" }, { status: 500 });
  }
  const sbAdmin = createAdminClient(url, key, { auth: { persistSession: false } });

  const { data: patient } = await sbAdmin
    .from("patients")
    .select("id, junction_user_id")
    .eq("profile_id", profile.id)
    .single();
  if (!patient) return NextResponse.json({ error: "no_patient_record" }, { status: 404 });

  // 1. Garante junction_user_id
  let junctionUserId = patient.junction_user_id;
  if (!junctionUserId) {
    try {
      const u = await createUser({ clientUserId: patient.id });
      junctionUserId = u.user_id;
      await sbAdmin
        .from("patients")
        .update({ junction_user_id: junctionUserId })
        .eq("id", patient.id);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return NextResponse.json(
        { error: "junction_create_user_failed", detail: msg.slice(0, 300) },
        { status: 502 },
      );
    }
  }

  // 2. Gera link token
  const body = (await req.json().catch(() => null)) as { redirect_url?: string; platform?: string } | null;
  const redirectUrl = normalizeRedirectUrl(body?.redirect_url, req);
  try {
    const token = await createLinkToken({
      userId: junctionUserId,
      redirectUrl,
    });
    const widgetUrl = `https://link.tryvital.io/?token=${encodeURIComponent(token.link_token)}`;
    return NextResponse.json({
      link_token: token.link_token,
      expires_at: token.expires_at,
      junction_user_id: junctionUserId,
      widget_url: widgetUrl,
      redirect_url: redirectUrl,
      platform: body?.platform ?? "web",
      supported_providers: FEATURED_WEARABLE_PROVIDERS.map((provider) => ({
        slug: provider.slug,
        label: provider.label,
        status: provider.status,
      })),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: "junction_link_token_failed", detail: msg.slice(0, 300) },
      { status: 502 },
    );
  }
}

function normalizeRedirectUrl(raw: string | undefined, req: NextRequest): string {
  const fallback = new URL("/conta/wearables?connected=1", req.nextUrl.origin).toString();
  if (!raw) return fallback;

  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "apexy:" || parsed.protocol === "apexyperformance:") {
      return parsed.toString();
    }

    const allowedHosts = new Set<string>([
      req.nextUrl.hostname,
      "apexy.app",
      "www.apexy.app",
    ]);
    const configuredSite = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.NEXT_PUBLIC_APP_URL;
    if (configuredSite) {
      allowedHosts.add(new URL(configuredSite).hostname);
    }
    return allowedHosts.has(parsed.hostname) ? parsed.toString() : fallback;
  } catch {
    return fallback;
  }
}
