import { NextRequest, NextResponse } from "next/server";
import { isValidCpf, unmaskCpf } from "@/lib/cpf";
import { isKnownSpecialty } from "@/lib/doctor/specialist-apps";
import { REF_COOKIE, captureReferralOnSignup, hashIpUa } from "@/lib/rewards/referral";
import { createAdminClient, createClient } from "@/lib/supabase/server";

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

async function captureReferral(request: NextRequest, profileId: string) {
  const refCode = request.cookies.get(REF_COOKIE)?.value;
  if (!refCode) return false;

  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
      ?? request.headers.get("x-real-ip")
      ?? null;
    const ua = request.headers.get("user-agent");
    await captureReferralOnSignup({
      newDoctorProfileId: profileId,
      referralCode: refCode,
      ipHash: hashIpUa(ip, ua),
      userAgent: ua ?? undefined,
    });
  } catch (err) {
    console.warn("[oauth-complete/referral] capture failed", err);
  }

  return true;
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized", code: "unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON", code: "invalid_json" }, { status: 400 });
  }

  const raw = body as {
    kind?: unknown;
    name?: unknown;
    cpf?: unknown;
    phone?: unknown;
    specialty?: unknown;
    registration_number?: unknown;
  };
  const kind = raw.kind;
  if (kind !== "user" && kind !== "doctor") {
    return NextResponse.json({ error: "Invalid completion kind", code: "invalid_kind" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: existingProfile } = await admin
    .from("profiles")
    .select("id, role, name")
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingProfile?.role === "admin") {
    return NextResponse.json({ ok: true, next: "/saude" });
  }

  if (kind === "user" && existingProfile?.role === "doctor") {
    return NextResponse.json({ ok: true, next: "/dashboard" });
  }

  const name = typeof raw.name === "string" && raw.name.trim()
    ? raw.name.trim().slice(0, 120)
    : existingProfile?.name ?? providerName(user.user_metadata, user.email);

  if (kind === "user") {
    const cpf = typeof raw.cpf === "string" ? unmaskCpf(raw.cpf) : "";
    if (!cpf || !isValidCpf(cpf)) {
      return NextResponse.json({ error: "Invalid CPF", code: "cpf_invalid" }, { status: 400 });
    }

    const profilePayload = {
      user_id: user.id,
      role: "patient" as const,
      name,
      cpf,
    };

    const { error: profileError } = existingProfile
      ? await admin.from("profiles").update(profilePayload).eq("id", existingProfile.id)
      : await admin.from("profiles").insert(profilePayload);

    if (profileError?.code === "23505") {
      return NextResponse.json({ error: "Duplicate CPF", code: "cpf_duplicate" }, { status: 409 });
    }
    if (profileError) {
      return NextResponse.json({ error: "Failed to update profile", code: "register_failed" }, { status: 500 });
    }

    return NextResponse.json({ ok: true, next: "/" });
  }

  const phone = typeof raw.phone === "string" ? raw.phone.trim().slice(0, 30) : "";
  const specialty = typeof raw.specialty === "string" ? raw.specialty : "";
  const registrationNumber =
    typeof raw.registration_number === "string" && raw.registration_number.trim()
      ? raw.registration_number.trim().slice(0, 80)
      : null;

  if (!phone || !isKnownSpecialty(specialty)) {
    return NextResponse.json(
      { error: "Missing professional fields", code: "doctor_fields_required" },
      { status: 400 },
    );
  }

  const profilePayload = {
    user_id: user.id,
    role: "doctor" as const,
    name,
    phone,
  };

  const { data: profile, error: profileError } = existingProfile
    ? await admin.from("profiles").update(profilePayload).eq("id", existingProfile.id).select("id").single()
    : await admin.from("profiles").insert(profilePayload).select("id").single();

  if (profileError || !profile) {
    return NextResponse.json({ error: "Failed to update profile", code: "register_failed" }, { status: 500 });
  }

  const { error: cleanupError } = await admin.from("patients").delete().eq("profile_id", profile.id);
  if (cleanupError) {
    return NextResponse.json({ error: "Failed to clean patient profile", code: "register_failed" }, { status: 500 });
  }

  const { data: existingDoctor } = await admin
    .from("doctors")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();

  const doctorPayload = {
    profile_id: profile.id,
    specialty,
    crn: registrationNumber,
  };

  const { error: doctorError } = existingDoctor
    ? await admin.from("doctors").update(doctorPayload).eq("id", existingDoctor.id)
    : await admin.from("doctors").insert(doctorPayload);

  if (doctorError) {
    return NextResponse.json({ error: "Failed to update doctor", code: "register_failed" }, { status: 500 });
  }

  const shouldDeleteRefCookie = await captureReferral(request, profile.id);
  const response = NextResponse.json({ ok: true, next: "/signup-pro" });
  if (shouldDeleteRefCookie) response.cookies.delete(REF_COOKIE);
  return response;
}
