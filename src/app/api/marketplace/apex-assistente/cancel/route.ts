// src/app/api/marketplace/apex-assistente/cancel/route.ts
//
// Doctor cancela a subscription do Apex Assistente. Não cancela cobranças
// pendentes (pra evitar conflito com webhook). Apenas marca canceled +
// canceled_at e impede novas renovações.
//
// User continua com acesso até current_period_end (sem reembolso).

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { APEX_ASSISTENTE_PLAN_KEY } from "@/lib/marketplace/apex-assistente";

export const runtime = "nodejs";
export const maxDuration = 15;

export async function POST(_req: NextRequest): Promise<NextResponse> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data: profile } = await sb
    .from("profiles")
    .select("id, role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile || profile.role !== "doctor") {
    return NextResponse.json({ error: "doctor_only" }, { status: 403 });
  }

  const { data: doctor } = await sb
    .from("doctors")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();
  if (!doctor) return NextResponse.json({ error: "no_doctor_record" }, { status: 404 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ error: "missing_supabase_env" }, { status: 500 });
  const sbAdmin = createAdminClient(url, key, { auth: { persistSession: false } });

  const { data: sub } = await sbAdmin
    .from("doctor_subscriptions")
    .select("id, status, current_period_end")
    .eq("doctor_id", doctor.id)
    .eq("plan", APEX_ASSISTENTE_PLAN_KEY)
    .in("status", ["active", "past_due", "pending"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!sub) {
    return NextResponse.json({ error: "no_active_subscription" }, { status: 404 });
  }

  const now = new Date().toISOString();
  const { error } = await sbAdmin
    .from("doctor_subscriptions")
    .update({
      status: "canceled",
      canceled_at: now,
    })
    .eq("id", sub.id);

  if (error) {
    return NextResponse.json({ error: "update_failed", detail: error.message }, { status: 500 });
  }

  console.log("[apex-assistente/cancel] subscription canceled", {
    subscriptionId: sub.id,
    doctorId: doctor.id,
    canceledAt: now,
    hadPeriodEnd: sub.current_period_end,
  });

  return NextResponse.json({
    ok: true,
    message:
      sub.current_period_end && new Date(sub.current_period_end).getTime() > Date.now()
        ? `Cancelado. Acesso continua até ${new Date(sub.current_period_end).toLocaleDateString("pt-BR")}.`
        : "Cancelado.",
    expires_at: sub.current_period_end,
  });
}
