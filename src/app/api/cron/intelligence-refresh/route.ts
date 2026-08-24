import { NextResponse } from "next/server";
import { isAuthorizedCronRequest } from "@/lib/security/cron-auth";
import { createAdminClient } from "@/lib/supabase/server";
import { refreshPatientIntelligence } from "@/lib/intelligence/refresh";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const result = await refreshPatientIntelligence(createAdminClient());
  return NextResponse.json(result, { status: result.ok ? 200 : 207 });
}
