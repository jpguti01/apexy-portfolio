import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isValidCpf, unmaskCpf } from "@/lib/cpf";
import { isKnownSpecialty } from "@/lib/doctor/specialist-apps";

export const OAUTH_SIGNUP_COOKIE = "apx_oauth_signup";
export const OAUTH_SIGNUP_MAX_AGE_SECONDS = 10 * 60;

type SignupDraft =
  | {
      kind: "user";
      name: string;
      cpf: string | null;
    }
  | {
      kind: "doctor";
      name: string;
      phone: string | null;
      specialty: string | null;
      registration_number: string | null;
    };

function signingSecret() {
  return (
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.SIGNUP_IP_SALT ??
    "apexy-oauth-signup-draft-v1"
  );
}

function sign(payload: string) {
  return crypto.createHmac("sha256", signingSecret()).update(payload).digest("base64url");
}

export function encodeSignupDraft(draft: SignupDraft) {
  const payload = Buffer.from(JSON.stringify(draft), "utf8").toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function decodeSignupDraft(value: string | undefined): SignupDraft | null {
  if (!value) return null;
  const [payload, signature] = value.split(".");
  if (!payload || !signature) return null;

  const expected = sign(payload);
  const expectedBuf = Buffer.from(expected);
  const signatureBuf = Buffer.from(signature);
  if (expectedBuf.length !== signatureBuf.length) return null;
  if (!crypto.timingSafeEqual(expectedBuf, signatureBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Partial<SignupDraft>;
    if (parsed.kind === "user") {
      const cpf = typeof parsed.cpf === "string" && isValidCpf(parsed.cpf)
        ? unmaskCpf(parsed.cpf)
        : null;
      return {
        kind: "user",
        name: typeof parsed.name === "string" ? parsed.name : "",
        cpf,
      };
    }
    if (parsed.kind === "doctor") {
      const specialty = typeof parsed.specialty === "string" && isKnownSpecialty(parsed.specialty)
        ? parsed.specialty
        : null;
      return {
        kind: "doctor",
        name: typeof parsed.name === "string" ? parsed.name : "",
        phone: typeof parsed.phone === "string" && parsed.phone.trim() ? parsed.phone.trim() : null,
        specialty,
        registration_number:
          typeof parsed.registration_number === "string" && parsed.registration_number.trim()
            ? parsed.registration_number.trim()
            : null,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON", code: "oauth_failed" }, { status: 400 });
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
  const name = typeof raw.name === "string" ? raw.name.trim().slice(0, 120) : "";

  let draft: SignupDraft;
  if (kind === "user") {
    const cpfRaw = typeof raw.cpf === "string" ? unmaskCpf(raw.cpf) : "";
    const cpf = cpfRaw && isValidCpf(cpfRaw) ? cpfRaw : null;
    draft = { kind, name, cpf };
  } else if (kind === "doctor") {
    const phone = typeof raw.phone === "string" ? raw.phone.trim().slice(0, 30) : "";
    const specialty = typeof raw.specialty === "string" && isKnownSpecialty(raw.specialty)
      ? raw.specialty
      : null;
    const registrationNumber =
      typeof raw.registration_number === "string" && raw.registration_number.trim()
        ? raw.registration_number.trim().slice(0, 80)
        : null;

    draft = {
      kind,
      name,
      phone: phone || null,
      specialty,
      registration_number: registrationNumber,
    };
  } else {
    return NextResponse.json({ error: "Invalid signup kind", code: "oauth_failed" }, { status: 400 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(OAUTH_SIGNUP_COOKIE, encodeSignupDraft(draft), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: OAUTH_SIGNUP_MAX_AGE_SECONDS,
    path: "/",
  });

  return response;
}
