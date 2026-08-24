// src/app/api/admin/food-audit/run/route.ts
//
// Endpoint manual pra admin auditar 1 alimento sob demanda.
//   POST /api/admin/food-audit/run { food_id: "<uuid>" }
//
// Auth: profile.role === 'admin'
// Reusa auditSingleFood pra ter shape consistente com o cron.

import { NextRequest, NextResponse } from "next/server";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { auditSingleFood } from "@/lib/food-auditor/audit-item";

export const maxDuration = 60;

export async function POST(req: NextRequest): Promise<NextResponse> {
  const sbAuth = await createServerClient();
  const { data: { user } } = await sbAuth.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data: profile } = await sbAuth
    .from("profiles")
    .select("role")
    .eq("user_id", user.id)
    .single();

  if (profile?.role !== "admin") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const body = (await req.json().catch(() => null)) as { food_id?: string } | null;
  const foodId = body?.food_id;
  if (!foodId) return NextResponse.json({ error: "food_id required" }, { status: 400 });

  // Service role pra escrever em food_audit_suggestions sem fricção RLS
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ error: "missing supabase env" }, { status: 500 });
  const sbAdmin = createAdminClient(url, key, { auth: { persistSession: false } });

  const { data: food, error: fetchErr } = await sbAdmin
    .from("food_library")
    .select("id, name, brand, category, calories, protein_g, fat_g, carbs_g, fiber_g, sodium_mg, barcode")
    .eq("id", foodId)
    .single();

  if (fetchErr || !food) {
    return NextResponse.json({ error: "food not found" }, { status: 404 });
  }

  const result = await auditSingleFood(sbAdmin, food);
  return NextResponse.json(result);
}
