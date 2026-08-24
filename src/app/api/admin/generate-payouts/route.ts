import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireRoleApi } from "@/lib/auth/require";
import { generatePayoutsForPeriod } from "@/lib/payouts/generate-payouts";

/**
 * Admin endpoint: gera payouts pendentes pra todos os especialistas no período.
 * Idempotente — chamadas duplicadas pro mesmo período retornam already_generated.
 *
 * Autenticação: role=admin via requireRoleApi.
 *
 * Body:
 *   period_start: "2026-04-01"
 *   period_end:   "2026-04-30"
 *   scheduled_for?: ISO timestamp (default dia 5 do mês seguinte)
 */
export async function POST(req: NextRequest) {
  const auth = await requireRoleApi(["admin"]);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.status === 401 ? "Não autorizado" : "Acesso negado" },
      { status: auth.status },
    );
  }

  let body: { period_start?: string; period_end?: string; scheduled_for?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  if (!body.period_start || !body.period_end) {
    return NextResponse.json(
      { error: "period_start e period_end obrigatórios (formato YYYY-MM-DD)" },
      { status: 400 },
    );
  }

  const supabase = createAdminClient();
  const result = await generatePayoutsForPeriod(supabase, {
    periodStart: body.period_start,
    periodEnd: body.period_end,
    scheduledFor: body.scheduled_for,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error ?? "Erro ao gerar payouts" }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    payouts_created: result.payoutsCreated,
    doctors_processed: result.doctorsProcessed,
    total_cents: result.totalCents,
    skipped: result.skipped,
  });
}
