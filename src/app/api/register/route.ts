import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { finalizeSignupProfile } from "@/lib/auth/signup-finalizer";
import { isValidCpf, unmaskCpf } from "@/lib/cpf";
import { REF_COOKIE, captureReferralOnSignup, hashIpUa } from "@/lib/rewards/referral";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const SIGNUP_MAX_PER_WINDOW = 5;
const SIGNUP_WINDOW_MINUTES = 15;

function getClientIpHash(request: NextRequest): string {
  const fwd = request.headers.get("x-forwarded-for");
  const real = request.headers.get("x-real-ip");
  const ip = fwd?.split(",")[0]?.trim() || real || "unknown";
  const salt = process.env.SIGNUP_IP_SALT ?? "apexy-signup-salt-v1";
  return crypto.createHash("sha256").update(ip + salt).digest("hex");
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, role = "patient" } = body as { name?: string; role?: "patient" | "doctor" };

    if (!name) return NextResponse.json({ error: "Missing name" }, { status: 400 });
    if (role !== "patient" && role !== "doctor") {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }

    const sessionClient = await createClient();
    const {
      data: { user },
    } = await sessionClient.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const userId = user.id;
    const supabase = createAdminClient();
    const ipHash = getClientIpHash(request);

    if (role === "doctor") {
      const { phone, specialty, registration_number } = body as {
        phone?: string;
        specialty?: string;
        registration_number?: string;
      };

      const result = await finalizeSignupProfile(supabase, {
        userId,
        role: "doctor",
        name,
        phone,
        specialty,
        registrationNumber: registration_number,
      });

      if (!result.ok) {
        return NextResponse.json({ error: result.message, code: result.code }, { status: result.status });
      }

      const refCode = request.cookies.get(REF_COOKIE)?.value;
      if (refCode) {
        try {
          const ip =
            request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
            request.headers.get("x-real-ip") ??
            null;
          const ua = request.headers.get("user-agent");
          await captureReferralOnSignup({
            newDoctorProfileId: result.profileId,
            referralCode: refCode,
            ipHash: hashIpUa(ip, ua),
            userAgent: ua ?? undefined,
          });
        } catch (err) {
          console.warn("[register/referral] capture failed", err);
        }
      }

      const response = NextResponse.json({ ok: true, profile_id: result.profileId });
      if (refCode) response.cookies.delete(REF_COOKIE);
      return response;
    }

    const { cpf, phone } = body as { cpf?: string; phone?: string };
    if (!cpf) {
      await recordAttempt(supabase, ipHash, "invalid_cpf");
      return NextResponse.json({ error: "CPF e obrigatorio." }, { status: 400 });
    }

    const cpfClean = unmaskCpf(cpf);
    if (!isValidCpf(cpfClean)) {
      await recordAttempt(supabase, ipHash, "invalid_cpf");
      return NextResponse.json({ error: "CPF invalido." }, { status: 400 });
    }

    const recentCount = await recordAttempt(supabase, ipHash, "ok");
    if (recentCount > SIGNUP_MAX_PER_WINDOW) {
      return NextResponse.json(
        {
          error: "Muitas tentativas de cadastro. Aguarde alguns minutos e tente novamente.",
          code: "rate_limited",
        },
        { status: 429 },
      );
    }

    const result = await finalizeSignupProfile(supabase, {
      userId,
      role: "patient",
      name,
      cpf: cpfClean,
      phone,
      rollbackAuthUserOnDuplicateCpf: true,
    });

    if (!result.ok) {
      await recordAttempt(
        supabase,
        ipHash,
        result.code === "duplicate_cpf" ? "duplicate_cpf" : "other_error",
      );
      return NextResponse.json({ error: result.message, code: result.code }, { status: result.status });
    }

    return NextResponse.json({ ok: true, profile_id: result.profileId });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

async function recordAttempt(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  ipHash: string,
  outcome: "ok" | "duplicate_cpf" | "invalid_cpf" | "other_error",
): Promise<number> {
  try {
    const { data } = await supabase.rpc("record_signup_attempt", {
      p_ip_hash: ipHash,
      p_outcome: outcome,
      p_window_minutes: SIGNUP_WINDOW_MINUTES,
    });
    return typeof data === "number" ? data : 0;
  } catch (err) {
    console.error("[register] record_signup_attempt failed", err);
    return 0;
  }
}
