import { type NextRequest, NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { finalizeSignupProfile, signupInputFromUserMetadata } from "@/lib/auth/signup-finalizer";
import { resolveConfirmRedirectPath } from "@/lib/auth/redirect-path";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = resolveConfirmRedirectPath(searchParams.get("next"), origin);

  if (!tokenHash || !type) {
    return NextResponse.redirect(`${origin}/login?error=invalid_link`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });

  if (error) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(error.message)}`,
    );
  }

  const signupInput = data.user ? signupInputFromUserMetadata(data.user) : null;
  if (signupInput) {
    const result = await finalizeSignupProfile(createAdminClient(), signupInput);
    if (!result.ok) {
      if (result.code === "missing_cpf" || result.code === "invalid_cpf") {
        return NextResponse.redirect(new URL("/oauth-complete?kind=user", origin));
      }
      if (result.code === "doctor_fields_required" || result.code === "invalid_specialty") {
        return NextResponse.redirect(new URL("/oauth-complete?kind=doctor", origin));
      }
      return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(result.code)}`);
    }
  }

  return NextResponse.redirect(new URL(next, origin));
}
