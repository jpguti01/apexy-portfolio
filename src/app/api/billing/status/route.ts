import { type NextRequest, NextResponse } from "next/server";
import { parsePaddleCheckoutExternalId } from "@/lib/paddle/external-id";
import { createClient, createAdminClient } from "@/lib/supabase/server";

/**
 * GET /api/billing/status?paymentId=<abacatepay_id>
 *
 * Usado pelo UpgradeCheckoutInline pra fazer poll do status do PIX após
 * mostrar o QR. Retorna { status: 'pending' | 'paid' | 'cancelled' } e,
 * se já paid, o tier ativo do paciente (pra UI atualizar).
 *
 * Auth: só o paciente dono da cobrança vê.
 */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const paymentId = request.nextUrl.searchParams.get("paymentId");
  if (!paymentId) {
    return NextResponse.json({ error: "Missing paymentId" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const admin = createAdminClient();

  const { data: payment } = await admin
    .from("payments")
    .select("status, external_id")
    .or(`abacatepay_id.eq.${paymentId},provider_payment_id.eq.${paymentId}`)
    .maybeSingle();

  if (!payment) return NextResponse.json({ error: "not_found" }, { status: 404 });

  // Cross-check: o externalId precisa amarrar com o paciente do user atual
  // (impede um paciente checando status de cobrança alheia).
  const externalId = payment.external_id;
  if (externalId && externalId.startsWith("sub_")) {
    const match = externalId.match(/^sub_(?:pro|master)_([0-9a-f-]{36})_\d+$/);
    if (match) {
      const patientId = match[1];
      const { data: patient } = await admin
        .from("patients")
        .select("subscription_tier, profiles!inner(user_id)")
        .eq("id", patientId)
        .maybeSingle();
      const profile = Array.isArray(patient?.profiles) ? patient?.profiles[0] : patient?.profiles;
      const ownerUserId = (profile as { user_id?: string } | undefined)?.user_id;
      if (ownerUserId !== user.id) {
        return NextResponse.json({ error: "forbidden" }, { status: 403 });
      }
      return NextResponse.json({
        status: payment.status,
        tier: patient?.subscription_tier ?? null,
      });
    }
  }

  const paddleRef = parsePaddleCheckoutExternalId(externalId);
  if (paddleRef) {
    if (paddleRef.audience === "patient") {
      const { data: patient } = await admin
        .from("patients")
        .select("subscription_tier, profiles!inner(user_id)")
        .eq("id", paddleRef.ownerId)
        .maybeSingle();
      const profile = Array.isArray(patient?.profiles) ? patient?.profiles[0] : patient?.profiles;
      const ownerUserId = (profile as { user_id?: string } | undefined)?.user_id;
      if (ownerUserId !== user.id) {
        return NextResponse.json({ error: "forbidden" }, { status: 403 });
      }
      return NextResponse.json({
        status: payment.status,
        tier: patient?.subscription_tier ?? null,
      });
    }

    const { data: doctor } = await admin
      .from("doctors")
      .select("subscription_tier, profiles!inner(user_id)")
      .eq("id", paddleRef.ownerId)
      .maybeSingle();
    const profile = Array.isArray(doctor?.profiles) ? doctor?.profiles[0] : doctor?.profiles;
    const ownerUserId = (profile as { user_id?: string } | undefined)?.user_id;
    if (ownerUserId !== user.id) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    return NextResponse.json({
      status: payment.status,
      tier: doctor?.subscription_tier ?? null,
    });
  }

  return NextResponse.json({ status: payment.status });
}
