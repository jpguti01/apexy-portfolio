import { NextResponse } from "next/server";
import { requireRoleApi } from "@/lib/auth/require";
import { createAdminClient } from "@/lib/supabase/server";
import { refreshPatientIntelligence } from "@/lib/intelligence/refresh";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST() {
  const auth = await requireRoleApi(["admin"]);
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: auth.status });
  }

  const result = await refreshPatientIntelligence(createAdminClient());
  return NextResponse.json(result, { status: result.ok ? 200 : 207 });
}
