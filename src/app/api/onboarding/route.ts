import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireRoleApi } from "@/lib/auth/require";

export async function POST(request: NextRequest) {
  // Onboarding é passo do paciente — doctor/admin não usam este fluxo.
  const auth = await requireRoleApi(["patient"]);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.status === 401 ? "Unauthorized" : "Forbidden" },
      { status: auth.status }
    );
  }

  let body: { birth_date?: string; height_cm?: number; goal: string; phone?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.goal) {
    return NextResponse.json({ error: "goal is required" }, { status: 400 });
  }

  const supabase = await createClient();
  const profile = { id: auth.ctx.profile.id };

  // upsert garante que a row existe mesmo que /api/register não tenha sido chamado
  const { error: patientError } = await supabase
    .from("patients")
    .upsert(
      {
        profile_id: profile.id,
        goal: body.goal,
        ...(body.birth_date ? { birth_date: body.birth_date } : {}),
        ...(body.height_cm != null ? { height_cm: body.height_cm } : {}),
      },
      { onConflict: "profile_id" }
    );

  if (patientError) {
    console.error("[onboarding] patient update error", patientError);
    return NextResponse.json({ error: patientError.message }, { status: 500 });
  }

  if (body.phone) {
    await supabase
      .from("profiles")
      .update({ phone: body.phone })
      .eq("id", profile.id);
  }

  return NextResponse.json({ ok: true });
}
