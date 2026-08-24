import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireRoleApi } from "@/lib/auth/require";

/**
 * Admin: cria, lista, desativa cupons.
 *
 * POST  /api/admin/coupons          → cria cupom
 * GET   /api/admin/coupons          → lista todos
 * PATCH /api/admin/coupons?id=xxx   → toggle active/desativa
 */

const VALID_TIERS = ["pro", "master"];
const VALID_AUDIENCE = ["patient", "doctor"];
const VALID_BILLING = ["monthly", "yearly"];

export async function POST(req: NextRequest) {
  const auth = await requireRoleApi(["admin"]);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.status === 401 ? "Não autorizado" : "Acesso negado" },
      { status: auth.status },
    );
  }

  let body: {
    code?: string;
    discount_type?: "percentage" | "fixed_amount";
    discount_value?: number;
    applies_to_tiers?: string[];
    applies_to_audience?: string[];
    applies_to_billing_period?: "monthly" | "yearly";
    max_uses?: number;
    per_user_limit?: number;
    starts_at?: string;
    expires_at?: string;
    notes?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  const code = body.code?.trim().toUpperCase();
  if (!code || code.length < 3 || code.length > 32) {
    return NextResponse.json({ error: "code precisa ter 3-32 caracteres" }, { status: 400 });
  }

  if (body.discount_type !== "percentage" && body.discount_type !== "fixed_amount") {
    return NextResponse.json({ error: "discount_type inválido" }, { status: 400 });
  }

  if (typeof body.discount_value !== "number" || body.discount_value <= 0) {
    return NextResponse.json({ error: "discount_value precisa ser > 0" }, { status: 400 });
  }

  if (body.discount_type === "percentage" && body.discount_value > 100) {
    return NextResponse.json({ error: "percentage não pode ser > 100" }, { status: 400 });
  }

  // Validações de arrays
  const tiers = body.applies_to_tiers ?? ["pro", "master"];
  if (!tiers.every((t) => VALID_TIERS.includes(t))) {
    return NextResponse.json({ error: "applies_to_tiers inválido" }, { status: 400 });
  }

  const audience = body.applies_to_audience ?? ["patient", "doctor"];
  if (!audience.every((a) => VALID_AUDIENCE.includes(a))) {
    return NextResponse.json({ error: "applies_to_audience inválido" }, { status: 400 });
  }

  if (body.applies_to_billing_period && !VALID_BILLING.includes(body.applies_to_billing_period)) {
    return NextResponse.json({ error: "applies_to_billing_period inválido" }, { status: 400 });
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("coupons")
    .insert({
      code,
      discount_type: body.discount_type,
      discount_value: body.discount_value,
      applies_to_tiers: tiers,
      applies_to_audience: audience,
      applies_to_billing_period: body.applies_to_billing_period ?? null,
      max_uses: body.max_uses ?? null,
      per_user_limit: body.per_user_limit ?? 1,
      starts_at: body.starts_at ?? new Date().toISOString(),
      expires_at: body.expires_at ?? null,
      notes: body.notes ?? null,
      created_by: auth.ctx.profile.id,
    })
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "Cupom com esse código já existe." }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, coupon: data });
}

export async function GET() {
  const auth = await requireRoleApi(["admin"]);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.status === 401 ? "Não autorizado" : "Acesso negado" },
      { status: auth.status },
    );
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("coupons")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ coupons: data ?? [] });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRoleApi(["admin"]);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.status === 401 ? "Não autorizado" : "Acesso negado" },
      { status: auth.status },
    );
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id obrigatório" }, { status: 400 });

  let body: { active?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  if (typeof body.active !== "boolean") {
    return NextResponse.json({ error: "active boolean obrigatório" }, { status: 400 });
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("coupons")
    .update({ active: body.active, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, coupon: data });
}
