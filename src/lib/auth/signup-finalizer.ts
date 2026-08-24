import type { User } from "@supabase/supabase-js";
import { isValidCpf, unmaskCpf } from "@/lib/cpf";
import { isKnownSpecialty } from "@/lib/doctor/specialist-apps";

type SignupRole = "patient" | "doctor";

type AdminClient = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  from: (table: string) => any;
  auth?: {
    admin?: {
      deleteUser?: (userId: string) => Promise<unknown>;
    };
  };
};

type FinalizeSignupInput = {
  userId: string;
  role: SignupRole;
  name: string;
  cpf?: string | null;
  phone?: string | null;
  specialty?: string | null;
  registrationNumber?: string | null;
  avatarUrl?: string | null;
  rollbackAuthUserOnDuplicateCpf?: boolean;
};

export type FinalizeSignupResult =
  | { ok: true; profileId: string }
  | { ok: false; status: number; code: string; message: string };

function cleanString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function getMetadata(user: Pick<User, "user_metadata">): Record<string, unknown> {
  return user.user_metadata && typeof user.user_metadata === "object"
    ? user.user_metadata
    : {};
}

export function signupInputFromUserMetadata(
  user: Pick<User, "id" | "user_metadata">,
): FinalizeSignupInput | null {
  const metadata = getMetadata(user);
  const accountKind = cleanString(metadata.account_kind);
  const role: SignupRole | null =
    accountKind === "doctor" ? "doctor" : accountKind === "user" ? "patient" : null;

  if (!role) return null;

  return {
    userId: user.id,
    role,
    name: cleanString(metadata.full_name) || cleanString(metadata.name) || "Apexy",
    cpf: cleanString(metadata.cpf) || null,
    phone: cleanString(metadata.phone) || null,
    specialty: cleanString(metadata.specialty) || null,
    registrationNumber: cleanString(metadata.registration_number) || null,
    avatarUrl:
      cleanString(metadata.avatar_url) ||
      cleanString(metadata.picture) ||
      cleanString(metadata.picture_url) ||
      null,
    rollbackAuthUserOnDuplicateCpf: true,
  };
}

export async function finalizeSignupProfile(
  supabase: AdminClient,
  input: FinalizeSignupInput,
): Promise<FinalizeSignupResult> {
  const name = input.name.trim();
  if (!name) {
    return { ok: false, status: 400, code: "missing_name", message: "Nome obrigatorio." };
  }

  if (input.role === "doctor") {
    return finalizeDoctorSignup(supabase, { ...input, name });
  }

  return finalizePatientSignup(supabase, { ...input, name });
}

async function finalizeDoctorSignup(
  supabase: AdminClient,
  input: FinalizeSignupInput & { name: string },
): Promise<FinalizeSignupResult> {
  const phone = input.phone?.trim() ?? "";
  const specialty = input.specialty?.trim() ?? "";
  if (!phone || !specialty) {
    return {
      ok: false,
      status: 400,
      code: "doctor_fields_required",
      message: "Telefone e especialidade sao obrigatorios.",
    };
  }
  if (!isKnownSpecialty(specialty)) {
    return { ok: false, status: 400, code: "invalid_specialty", message: "Especialidade invalida." };
  }

  const profilePayload: Record<string, unknown> = {
    user_id: input.userId,
    role: "doctor",
    name: input.name,
    phone,
  };
  if (input.avatarUrl) profilePayload.avatar_url = input.avatarUrl;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .upsert(profilePayload, { onConflict: "user_id" })
    .select("id")
    .single();

  if (profileError || !profile) {
    return {
      ok: false,
      status: 500,
      code: "profile_write_failed",
      message: profileError?.message ?? "Falha ao salvar perfil.",
    };
  }

  const { error: cleanupError } = await supabase.from("patients").delete().eq("profile_id", profile.id);
  if (cleanupError) {
    return { ok: false, status: 500, code: "patient_cleanup_failed", message: cleanupError.message };
  }

  const { error: doctorError } = await supabase
    .from("doctors")
    .upsert(
      {
        profile_id: profile.id,
        crn: input.registrationNumber?.trim() || null,
        specialty,
      },
      { onConflict: "profile_id" },
    );

  if (doctorError) {
    return { ok: false, status: 500, code: "doctor_write_failed", message: doctorError.message };
  }

  return { ok: true, profileId: profile.id };
}

async function finalizePatientSignup(
  supabase: AdminClient,
  input: FinalizeSignupInput & { name: string },
): Promise<FinalizeSignupResult> {
  const cpf = unmaskCpf(input.cpf ?? "");
  if (!cpf) {
    return { ok: false, status: 400, code: "missing_cpf", message: "CPF obrigatorio." };
  }
  if (!isValidCpf(cpf)) {
    return { ok: false, status: 400, code: "invalid_cpf", message: "CPF invalido." };
  }

  const profilePayload: Record<string, unknown> = {
    user_id: input.userId,
    role: "patient",
    name: input.name,
    cpf,
  };
  if (input.phone?.trim()) profilePayload.phone = input.phone.trim();
  if (input.avatarUrl) profilePayload.avatar_url = input.avatarUrl;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .upsert(profilePayload, { onConflict: "user_id" })
    .select("id")
    .single();

  if (profileError || !profile) {
    if (profileError?.code === "23505") {
      if (input.rollbackAuthUserOnDuplicateCpf && supabase.auth?.admin?.deleteUser) {
        try {
          await supabase.auth.admin.deleteUser(input.userId);
        } catch (rollbackErr) {
          console.error("[signup-finalizer] rollback duplicate CPF auth user failed", {
            user_id: input.userId,
            rollbackErr,
          });
        }
      }
      return { ok: false, status: 409, code: "duplicate_cpf", message: "CPF ja cadastrado." };
    }

    return {
      ok: false,
      status: 500,
      code: "profile_write_failed",
      message: profileError?.message ?? "Falha ao salvar perfil.",
    };
  }

  const { error: doctorCleanupError } = await supabase.from("doctors").delete().eq("profile_id", profile.id);
  if (doctorCleanupError) {
    return { ok: false, status: 500, code: "doctor_cleanup_failed", message: doctorCleanupError.message };
  }

  const { data: patient, error: patientLookupError } = await supabase
    .from("patients")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();

  if (patientLookupError) {
    return { ok: false, status: 500, code: "patient_lookup_failed", message: patientLookupError.message };
  }

  if (!patient) {
    const { error: patientError } = await supabase.from("patients").insert({ profile_id: profile.id });
    if (patientError) {
      return { ok: false, status: 500, code: "patient_write_failed", message: patientError.message };
    }
  }

  return { ok: true, profileId: profile.id };
}
