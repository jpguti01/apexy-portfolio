import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getPricingRule } from "@/lib/marketplace/pricing-rules";
import { validatePrice } from "@/lib/marketplace/validate-price";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null) as { monthly_price_cents?: number } | null;
  const price = body?.monthly_price_cents;
  if (typeof price !== "number" || !Number.isInteger(price) || price <= 0) {
    return NextResponse.json({ error: "invalid_price" }, { status: 400 });
  }

  const { data: profile } = await supabase.from("profiles").select("id").eq("user_id", user.id).maybeSingle();
  if (!profile) return NextResponse.json({ error: "profile_not_found" }, { status: 404 });

  const { data: doctor } = await supabase
    .from("doctors")
    .select("id, specialty")
    .eq("profile_id", profile.id)
    .maybeSingle();
  if (!doctor) return NextResponse.json({ error: "doctor_not_found" }, { status: 404 });
  if (!doctor.specialty) return NextResponse.json({ error: "no_specialty" }, { status: 422 });

  const rule = await getPricingRule(supabase, doctor.specialty);
  if (!rule) return NextResponse.json({ error: "no_pricing_rule_for_specialty" }, { status: 422 });

  const validation = validatePrice(price, rule);
  if (!validation.ok) {
    return NextResponse.json({ error: "out_of_range", reason: validation.reason }, { status: 422 });
  }

  const { error } = await supabase
    .from("doctors")
    .update({ monthly_price_cents: price, pricing_published_at: new Date().toISOString() })
    .eq("id", doctor.id);
  if (error) return NextResponse.json({ error: "save_failed" }, { status: 500 });

  return NextResponse.json({ ok: true, monthly_price_cents: price });
}
