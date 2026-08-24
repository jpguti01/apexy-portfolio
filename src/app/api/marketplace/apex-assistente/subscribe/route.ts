// src/app/api/marketplace/apex-assistente/subscribe/route.ts
//
// Doctor inicia subscription do Apex Assistente (R$199/mês).
// Cria row em doctor_subscriptions (status='pending') + charge PIX no AbacatePay.
//
// Idempotência: se já existe subscription active ou pending, retorna a existente.
// Fluxo: doctor cliques "Ativar" → POST → recebe { qr_code_url, charge_id, sub_id }
//        → mostra QR code → AbacatePay webhook → status='active'

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createPixCharge } from "@/lib/abacatepay/client";
import {
  APEX_ASSISTENTE_PRICE_BRL,
  APEX_ASSISTENTE_PLAN_KEY,
  formatAssistantExternalId,
  isAssistantActive,
} from "@/lib/marketplace/apex-assistente";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(_req: NextRequest): Promise<NextResponse> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data: profile } = await sb
    .from("profiles")
    .select("id, name, cpf, phone, role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile) return NextResponse.json({ error: "no_profile" }, { status: 404 });
  if (profile.role !== "doctor") {
    return NextResponse.json({ error: "doctor_only" }, { status: 403 });
  }

  if (!profile.cpf) {
    return NextResponse.json(
      { error: "cpf_required", message: "CPF é obrigatório pra ativar assinatura. Cadastre em /conta/cpf." },
      { status: 400 },
    );
  }

  const { data: doctor } = await sb
    .from("doctors")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();
  if (!doctor) return NextResponse.json({ error: "no_doctor_record" }, { status: 404 });

  // Service role pra ignorar RLS na escrita
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    return NextResponse.json({ error: "missing_supabase_env" }, { status: 500 });
  }
  const sbAdmin = createAdminClient(url, key, { auth: { persistSession: false } });

  // Idempotência: já tem subscription ativa ou pending recente?
  const { data: existing } = await sbAdmin
    .from("doctor_subscriptions")
    .select("id, status, current_period_end, abacatepay_subscription_id")
    .eq("doctor_id", doctor.id)
    .eq("plan", APEX_ASSISTENTE_PLAN_KEY)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existing && isAssistantActive(existing)) {
    return NextResponse.json({
      error: "already_active",
      message: "Você já tem o Apex Assistente ativo.",
      subscription_id: existing.id,
    }, { status: 409 });
  }

  // Reusa row pending OU cria nova
  let subscriptionId: string;
  if (existing && existing.status === "pending") {
    subscriptionId = existing.id;
  } else {
    const { data: newSub, error: insertErr } = await sbAdmin
      .from("doctor_subscriptions")
      .insert({
        doctor_id: doctor.id,
        plan: APEX_ASSISTENTE_PLAN_KEY,
        status: "pending",
      })
      .select("id")
      .single();
    if (insertErr || !newSub) {
      return NextResponse.json({ error: "insert_failed", detail: insertErr?.message }, { status: 500 });
    }
    subscriptionId = newSub.id;
  }

  // Cria charge PIX no AbacatePay
  try {
    const charge = await createPixCharge({
      amount: APEX_ASSISTENTE_PRICE_BRL,
      description: "Apex Assistente — assinatura mensal",
      customer: {
        name: profile.name ?? "Profissional Apex",
        taxId: profile.cpf.replace(/\D/g, ""),
        email: user.email ?? "contato@apexy.app",
        cellphone: (profile.phone ?? "11999999999").replace(/\D/g, ""),
      },
      externalId: formatAssistantExternalId(subscriptionId, 1),
      expiresIn: 3 * 24 * 60 * 60, // 3 dias
    });

    // Audit trail leve em admin_alerts (a tabela doctor_subscription_events
    // existe mas tem outro schema — pra eventos de tier change Pro/Master).
    console.log("[apex-assistente/subscribe] charge created", {
      subscriptionId,
      chargeId: charge.id,
      doctorId: doctor.id,
      amount: charge.amount,
    });

    return NextResponse.json({
      ok: true,
      subscription_id: subscriptionId,
      charge_id: charge.id,
      amount_brl: APEX_ASSISTENTE_PRICE_BRL,
      // AbacatePay v2 retorna o link no `url` da charge — pra PIX é a página com QR code
      payment_url: (charge as { url?: string }).url ?? null,
      brcode: (charge as { brcode?: string }).brcode ?? null,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: "charge_failed", detail: msg.slice(0, 300) }, { status: 502 });
  }
}
