import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { ParsedMemberRow } from "./csv-parser";

type ProfileInsert = Database["public"]["Tables"]["profiles"]["Insert"];
type PatientInsert = Database["public"]["Tables"]["patients"]["Insert"];
type GymMemberInsert = Database["public"]["Tables"]["gym_members"]["Insert"];

// Note: email from CSV is currently discarded — profiles has no email column. Phone is the only contact channel pra Fase 1.
export function buildShadowProfilePayload(row: ParsedMemberRow): ProfileInsert {
  return {
    user_id: null,
    role: "patient",
    claim_status: "unclaimed",
    name: row.name,
    phone: row.phone,
  } as ProfileInsert;
}

export function buildPatientPayload(row: ParsedMemberRow, profileId: string): PatientInsert {
  return {
    profile_id: profileId,
    birth_date: row.birthDate,
  } as PatientInsert;
}

export function buildGymMemberPayload(
  row: ParsedMemberRow,
  gymId: string,
  patientId: string,
): GymMemberInsert {
  return {
    gym_id: gymId,
    patient_id: patientId,
    source: "csv_import",
    status: row.status,
    joined_at: row.joinedAt ?? undefined,
  } as GymMemberInsert;
}

export interface CreatedMember {
  profileId: string;
  patientId: string;
  gymMemberId: string;
  inviteTokenRaw: string | null;
}

export async function createGymMember(
  supabase: SupabaseClient<Database>,
  row: ParsedMemberRow,
  gymId: string,
): Promise<CreatedMember> {
  const { data: profile, error: pErr } = await supabase
    .from("profiles")
    .insert(buildShadowProfilePayload(row))
    .select("id")
    .single();
  if (pErr || !profile) throw new Error(`profile insert: ${pErr?.message ?? "no row"}`);

  const { data: patient, error: paErr } = await supabase
    .from("patients")
    .insert(buildPatientPayload(row, profile.id))
    .select("id")
    .single();
  if (paErr || !patient) throw new Error(`patient insert: ${paErr?.message ?? "no row"}`);

  const { data: gm, error: gmErr } = await supabase
    .from("gym_members")
    .insert(buildGymMemberPayload(row, gymId, patient.id))
    .select("id")
    .single();
  if (gmErr || !gm) throw new Error(`gym_member insert: ${gmErr?.message ?? "no row"}`);

  return {
    profileId: profile.id,
    patientId: patient.id,
    gymMemberId: gm.id,
    inviteTokenRaw: null,
  };
}
