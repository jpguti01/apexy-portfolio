import { NextRequest, NextResponse } from "next/server";

const LINKEDIN_AUTH_HOST = "api.linkedin.com";

function supabaseUrl() {
  return process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
}

function isSupabaseAuthorizeUrl(value: string) {
  try {
    const url = new URL(value);
    const base = new URL(supabaseUrl());
    return url.origin === base.origin && url.pathname === "/auth/v1/authorize";
  } catch {
    return false;
  }
}

function sanitizeLinkedInUrl(value: string) {
  const url = new URL(value);
  if (url.hostname !== LINKEDIN_AUTH_HOST || url.pathname !== "/oauth/v2/authorization") {
    throw new Error("Invalid LinkedIn authorization URL");
  }

  // Supabase already stores redirect_to in the OAuth state. LinkedIn rejects
  // the extra non-standard parameter even though redirect_uri is correct.
  url.searchParams.delete("redirect_to");
  return url.toString();
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const raw = body as { provider?: unknown; url?: unknown };
  if (raw.provider !== "linkedin_oidc" || typeof raw.url !== "string") {
    return NextResponse.json({ error: "Invalid OAuth provider" }, { status: 400 });
  }

  if (!isSupabaseAuthorizeUrl(raw.url)) {
    return NextResponse.json({ error: "Invalid OAuth URL" }, { status: 400 });
  }

  const authorizeResponse = await fetch(raw.url, {
    cache: "no-store",
    redirect: "manual",
  });
  const location = authorizeResponse.headers.get("location");
  if (!location) {
    return NextResponse.json({ error: "OAuth provider URL unavailable" }, { status: 502 });
  }

  try {
    return NextResponse.json({ url: sanitizeLinkedInUrl(location) });
  } catch {
    return NextResponse.json({ error: "Invalid OAuth provider URL" }, { status: 502 });
  }
}
