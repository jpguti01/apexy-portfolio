import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRoleApi } from "@/lib/auth/require";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { untyped } from "@/lib/supabase/untyped";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

const PatchSchema = z.object({
  action: z.enum(["acknowledge", "resolve", "dismiss", "reopen"]),
});

export async function PATCH(request: NextRequest, { params }: { params: Params }) {
  const auth = await requireRoleApi(["admin", "doctor"]);
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: auth.status });
  }

  let body: z.infer<typeof PatchSchema>;
  try {
    body = PatchSchema.parse(await request.json());
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_payload" }, { status: 400 });
  }

  const { id } = await params;
  const now = new Date().toISOString();
  const supabase = await createClient();
  const update = buildUpdatePayload(body.action, auth.ctx.profile.id, now);

  const { data, error } = await untyped(supabase)
    .from("apex_safety_signals")
    .update(update)
    .eq("id", id)
    .select("id, status, patient_id, doctor_id, signal_key, severity")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
  }

  await auditSignalAction({
    action: body.action,
    profileId: auth.ctx.profile.id,
    role: auth.ctx.profile.role,
    signal: data as SignalAuditRow,
  });

  return NextResponse.json({ ok: true, signal: data });
}

type SignalAuditRow = {
  id: string;
  status: string;
  patient_id: string | null;
  doctor_id: string | null;
  signal_key: string;
  severity: string;
};

async function auditSignalAction(args: {
  action: z.infer<typeof PatchSchema>["action"];
  profileId: string;
  role: string;
  signal: SignalAuditRow;
}) {
  try {
    await createAdminClient().from("apex_audit").insert({
      profile_id: args.profileId,
      doctor_id: args.signal.doctor_id,
      patient_id: args.signal.patient_id,
      role: args.role,
      scope: "intelligence",
      tool_name: "safety_signal_status_update",
      success: true,
      entity_type: "apex_safety_signal",
      entity_id: args.signal.id,
      result_text: `${args.action}:${args.signal.status}`,
      tool_input: {
        action: args.action,
        signal_key: args.signal.signal_key,
        severity: args.signal.severity,
      },
    });
  } catch (err) {
    console.error("[intelligence] failed to audit safety signal action", err);
  }
}

function buildUpdatePayload(action: z.infer<typeof PatchSchema>["action"], profileId: string, now: string) {
  if (action === "acknowledge") {
    return {
      status: "acknowledged",
      acknowledged_by_profile_id: profileId,
      acknowledged_at: now,
    };
  }

  if (action === "resolve") {
    return {
      status: "resolved",
      acknowledged_by_profile_id: profileId,
      acknowledged_at: now,
      resolved_by_profile_id: profileId,
      resolved_at: now,
    };
  }

  if (action === "dismiss") {
    return {
      status: "dismissed",
      resolved_by_profile_id: profileId,
      resolved_at: now,
    };
  }

  return {
    status: "open",
    acknowledged_by_profile_id: null,
    acknowledged_at: null,
    resolved_by_profile_id: null,
    resolved_at: null,
  };
}
