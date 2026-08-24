import { NextRequest, NextResponse } from "next/server";
import { requireRoleApi } from "@/lib/auth/require";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { generateInviteToken } from "@/lib/invitations/token";
import {
  computeInvitationExpiry,
  supersedeActiveInvitation,
} from "@/lib/invitations/lifecycle";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireRoleApi(["doctor"]);
  if (!auth.ok) {
    return NextResponse.json({ error: "unauthorized" }, { status: auth.status });
  }

  const { id: patientId } = await params;
  const supabase = await createClient();
  const admin = createAdminClient();

  const { data: patient } = await supabase
    .from("patients")
    .select(
      "id, profile_id, assigned_doctor_id, profiles!patients_profile_id_fkey(claim_status)",
    )
    .eq("id", patientId)
    .single();

  if (!patient) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const profileRow = Array.isArray(patient.profiles)
    ? patient.profiles[0]
    : patient.profiles;
  if (profileRow?.claim_status === "claimed") {
    return NextResponse.json({ error: "already_claimed" }, { status: 409 });
  }

  const { data: doctor } = await supabase
    .from("doctors")
    .select("id")
    .eq("profile_id", auth.ctx.profile.id)
    .single();
  if (!doctor || doctor.id !== patient.assigned_doctor_id) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  await supersedeActiveInvitation(admin, patientId);

  const { raw, hash } = generateInviteToken();
  const expiresAt = computeInvitationExpiry();

  const { error: insErr } = await admin.from("patient_invitations").insert({
    patient_id: patientId,
    doctor_id: doctor.id,
    token_hash: hash,
    expires_at: expiresAt.toISOString(),
  });
  if (insErr) {
    return NextResponse.json({ error: "insert_failed" }, { status: 500 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://apexy.app";
  return NextResponse.json({
    ok: true,
    invite_url: `${appUrl}/i/${raw}`,
    expires_at: expiresAt.toISOString(),
  });
}
