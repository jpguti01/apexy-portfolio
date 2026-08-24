import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logTierChange } from "@/lib/tiers";
import type { Tier } from "@/lib/tiers";
import { evaluateMilestonesForPatient } from "@/lib/tokens";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { data: actor } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("user_id", user.id)
    .single();
  if (actor?.role !== "admin") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let body: { patient_id?: string; to_tier?: Tier; notes?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  if (!body.patient_id || !body.to_tier) {
    return NextResponse.json({ error: "missing_fields" }, { status: 400 });
  }
  if (!["free", "pro", "master"].includes(body.to_tier)) {
    return NextResponse.json({ error: "invalid_tier" }, { status: 400 });
  }

  const { data: current } = await supabase
    .from("patients")
    .select("subscription_tier")
    .eq("id", body.patient_id)
    .single();
  if (!current) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  if (current.subscription_tier === body.to_tier) {
    return NextResponse.json({ ok: true, noop: true });
  }

  const { error } = await supabase
    .from("patients")
    .update({ subscription_tier: body.to_tier })
    .eq("id", body.patient_id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await logTierChange(supabase, {
    patient_id: body.patient_id,
    from_tier: current.subscription_tier as Tier,
    to_tier: body.to_tier,
    reason: "admin_manual",
    actor_profile_id: actor.id,
    notes: body.notes,
  });

  // Upgrade Free→Pro pode disparar milestone one_pro_referral pro indicador
  // (se existir um row em referrals com referred_id = patient.id).
  // Best-effort: nenhuma falha bloqueia o set-tier.
  if (body.to_tier === "pro" && current.subscription_tier !== "pro") {
    try {
      const { data: ref } = await supabase
        .from("referrals")
        .select("referrer_id")
        .eq("referred_id", body.patient_id)
        .eq("status", "converted")
        .maybeSingle();
      if (ref?.referrer_id) {
        await evaluateMilestonesForPatient(supabase, ref.referrer_id);
      }
    } catch (err) {
      console.warn("[admin/set-tier] milestone evaluation failed", err);
    }
  }

  return NextResponse.json({ ok: true });
}
