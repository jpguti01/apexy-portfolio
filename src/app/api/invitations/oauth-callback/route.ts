import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { hashToken } from "@/lib/invitations/token";
import { classifyInvitationState } from "@/lib/invitations/lifecycle";

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const token = url.searchParams.get("token");
  const code = url.searchParams.get("code");

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://apexy.app";

  if (!token || !code) {
    return NextResponse.redirect(`${appUrl}/login?error=oauth_invalid`);
  }

  const supabase = await createClient();
  const { error: exchangeErr } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeErr) {
    return NextResponse.redirect(`${appUrl}/login?error=oauth_exchange`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(`${appUrl}/login?error=oauth_no_user`);
  }

  const admin = createAdminClient();
  const tokenHash = hashToken(token);

  const { data: invitation } = await admin
    .from("patient_invitations")
    .select("expires_at, consumed_at, superseded_at")
    .eq("token_hash", tokenHash)
    .maybeSingle();
  if (!invitation || classifyInvitationState(invitation) !== "active") {
    return NextResponse.redirect(`${appUrl}/i/${token}?error=invalid`);
  }

  const { data: rpcRes, error: rpcErr } = await admin.rpc(
    "claim_patient_invitation",
    { p_token_hash: tokenHash, p_user_id: user.id },
  );
  if (rpcErr) {
    return NextResponse.redirect(`${appUrl}/i/${token}?error=claim_failed`);
  }
  const r = rpcRes as { ok: boolean; reason?: string };
  if (!r.ok) {
    if (r.reason === "user_already_linked") {
      return NextResponse.redirect(
        `${appUrl}/i/${token}?error=user_already_linked`,
      );
    }
    return NextResponse.redirect(`${appUrl}/i/${token}?error=invalid`);
  }

  return NextResponse.redirect(`${appUrl}/hoje?welcome=1`);
}
