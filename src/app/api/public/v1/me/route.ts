import { NextResponse } from "next/server";
import { authenticateConnectRequest, auditConnectRequest } from "@/lib/connect/auth";

export async function GET(req: Request) {
  const auth = await authenticateConnectRequest(req, ["read:profile"]);
  if (!auth.ok) return auth.response;

  const { ctx } = auth;
  const { data: patient, error } = await ctx.admin
    .from("patients")
    .select("id, goal, nutrition_goal, activity_level, subscription_tier, profiles!inner(name, avatar_url)")
    .eq("id", ctx.patientId)
    .maybeSingle();

  if (error || !patient) {
    await auditConnectRequest({
      ctx,
      method: "GET",
      path: "/api/public/v1/me",
      scope: "read:profile",
      statusCode: 500,
      error: error?.message ?? "patient_not_found",
    });
    return NextResponse.json({ error: "internal" }, { status: 500 });
  }

  await auditConnectRequest({
    ctx,
    method: "GET",
    path: "/api/public/v1/me",
    scope: "read:profile",
    statusCode: 200,
  });

  const profile = Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles;
  return NextResponse.json({
    id: patient.id,
    name: profile?.name ?? null,
    avatar_url: profile?.avatar_url ?? null,
    goal: patient.goal ?? patient.nutrition_goal ?? null,
    activity_level: patient.activity_level ?? null,
    plan: patient.subscription_tier ?? "free",
    scopes: ctx.scopes,
  });
}
