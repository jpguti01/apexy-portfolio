import { NextResponse } from "next/server";
import { requireRoleApi } from "@/lib/auth/require";
import { createAdminClient } from "@/lib/supabase/server";
import { asConnectClient } from "@/lib/connect/database-extensions";

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const auth = await requireRoleApi(["patient", "admin"]);
  if (!auth.ok) return NextResponse.json({ error: "unauthorized" }, { status: auth.status });

  const admin = asConnectClient(createAdminClient());
  const { data: patient } = await admin
    .from("patients")
    .select("id")
    .eq("profile_id", auth.ctx.profile.id)
    .maybeSingle();
  if (!patient) return NextResponse.json({ error: "patient_required" }, { status: 400 });

  const now = new Date().toISOString();
  const { data, error } = await admin
    .from("connect_consents")
    .update({ status: "revoked", revoked_at: now })
    .eq("id", id)
    .eq("patient_id", patient.id)
    .select("id, app_id");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data || data.length === 0) return NextResponse.json({ error: "not_found" }, { status: 404 });

  await Promise.all([
    admin.from("connect_access_tokens").update({ revoked_at: now }).eq("consent_id", id).is("revoked_at", null),
    admin.from("connect_refresh_tokens").update({ revoked_at: now }).eq("consent_id", id).is("revoked_at", null),
  ]);

  return NextResponse.json({ ok: true });
}
