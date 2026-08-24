import { NextRequest, NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { REF_COOKIE, captureReferralOnSignup, hashIpUa } from "@/lib/rewards/referral";
import {
  decodeSignupDraft,
  OAUTH_SIGNUP_COOKIE,
} from "../oauth-signup-draft/route";

type SignupKind = "user" | "doctor";

function appUrl() {
  return process.env.NEXT_PUBLIC_APP_URL ?? "https://apexy.app";
}

function redirectWithCleanup(path: string) {
  const response = NextResponse.redirect(new URL(path, appUrl()));
  response.cookies.set(OAUTH_SIGNUP_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
  return response;
}

function redirectError(code: string, kind?: SignupKind) {
  const search = new URLSearchParams({ error: code });
  if (kind) search.set("kind", kind);
  return redirectWithCleanup(`/login?${search.toString()}`);
}

function providerName(userMetadata: Record<string, unknown>, email: string | undefined) {
  const fullName = userMetadata.full_name;
  const name = userMetadata.name;
  const givenName = userMetadata.given_name;
  const familyName = userMetadata.family_name;

  if (typeof fullName === "string" && fullName.trim()) return fullName.trim();
  if (typeof name === "string" && name.trim()) return name.trim();
  if (typeof givenName === "string" && givenName.trim()) {
    return [givenName, typeof familyName === "string" ? familyName : ""].filter(Boolean).join(" ").trim();
  }
  return email?.split("@")[0] ?? "Apexy";
}

function providerAvatar(userMetadata: Record<string, unknown>) {
  for (const key of ["avatar_url", "picture", "picture_url"]) {
    const value = userMetadata[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const draft = decodeSignupDraft(request.cookies.get(OAUTH_SIGNUP_COOKIE)?.value);
  const kind = draft?.kind;

  if (!code || !draft) {
    return redirectError("oauth_invalid", kind);
  }

  const supabase = await createClient();
  const { error: exchangeErr } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeErr) {
    return redirectError("oauth_exchange", kind);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return redirectError("oauth_no_user", kind);
  }

  const admin = createAdminClient();
  const { data: existingProfile } = await admin
    .from("profiles")
    .select("id, role, cpf, phone, avatar_url")
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingProfile?.role === "admin") {
    return redirectWithCleanup("/saude");
  }

  if (existingProfile?.role === "doctor" && draft.kind === "user") {
    return redirectWithCleanup("/dashboard");
  }

  const name = draft.name.trim() || providerName(user.user_metadata, user.email);
  const avatarUrl = providerAvatar(user.user_metadata);

  if (draft.kind === "doctor") {
    const phone = draft.phone ?? existingProfile?.phone ?? null;
    const profilePayload: {
      user_id: string;
      role: "doctor";
      name: string;
      phone: string | null;
      avatar_url?: string;
    } = {
      user_id: user.id,
      role: "doctor",
      name,
      phone,
    };
    if (avatarUrl) profilePayload.avatar_url = avatarUrl;

    const { data: profile, error: profileError } = existingProfile
      ? await admin
          .from("profiles")
          .update(profilePayload)
          .eq("id", existingProfile.id)
          .select("id")
          .single()
      : await admin
          .from("profiles")
          .insert(profilePayload)
          .select("id")
          .single();

    if (profileError || !profile) {
      return redirectError("oauth_register_failed", "doctor");
    }

    await admin.from("patients").delete().eq("profile_id", profile.id);

    if (!phone || !draft.specialty) {
      return redirectWithCleanup("/oauth-complete?kind=doctor");
    }

    const { data: existingDoctor } = await admin
      .from("doctors")
      .select("id")
      .eq("profile_id", profile.id)
      .maybeSingle();

    const doctorPayload = {
      profile_id: profile.id,
      specialty: draft.specialty,
      crn: draft.registration_number,
    };

    const { error: doctorError } = existingDoctor
      ? await admin.from("doctors").update(doctorPayload).eq("id", existingDoctor.id)
      : await admin.from("doctors").insert(doctorPayload);

    if (doctorError) {
      return redirectError("oauth_register_failed", "doctor");
    }

    const refCode = request.cookies.get(REF_COOKIE)?.value;
    if (refCode) {
      try {
        const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
          ?? request.headers.get("x-real-ip")
          ?? null;
        const ua = request.headers.get("user-agent");
        await captureReferralOnSignup({
          newDoctorProfileId: profile.id,
          referralCode: refCode,
          ipHash: hashIpUa(ip, ua),
          userAgent: ua ?? undefined,
        });
      } catch (err) {
        console.warn("[oauth-signup/referral] capture failed", err);
      }
    }

    const response = redirectWithCleanup("/signup-pro");
    if (refCode) response.cookies.delete(REF_COOKIE);
    return response;
  }

  const cpf = draft.cpf ?? existingProfile?.cpf ?? null;
  const profilePayload: {
    user_id: string;
    role: "patient";
    name: string;
    cpf?: string;
    avatar_url?: string;
  } = {
    user_id: user.id,
    role: "patient",
    name,
  };
  if (cpf) profilePayload.cpf = cpf;
  if (avatarUrl) profilePayload.avatar_url = avatarUrl;

  const { error: profileError } = existingProfile
    ? await admin.from("profiles").update(profilePayload).eq("id", existingProfile.id)
    : await admin.from("profiles").insert(profilePayload);

  if (profileError?.code === "23505") {
    return redirectError("oauth_cpf_duplicate", "user");
  }
  if (profileError) {
    return redirectError("oauth_register_failed", "user");
  }

  if (!cpf) {
    return redirectWithCleanup("/oauth-complete?kind=user");
  }

  return redirectWithCleanup("/");
}
