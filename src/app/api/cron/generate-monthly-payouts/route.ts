import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { generatePayoutsForPeriod } from "@/lib/payouts/generate-payouts";

/**
 * Cron mensal: gera payouts pendentes pro mês anterior.
 *
 * Recomendação de schedule (vercel.json): `"0 1 1 * *"` — dia 1 às 01:00 UTC.
 *
 * NOTA: Hobby plan tem limite de 2 crons. Apexy já usa 2 (apex-briefing +
 * tokens-recalc-cap). Pra adicionar este como 3o cron precisa Pro plan,
 * OU multiplexar dentro de um cron existente (chamar este endpoint via fetch
 * de apex-briefing quando today.day === 1).
 *
 * Auth: header `Authorization: Bearer <CRON_SECRET>` (mesmo padrão dos outros).
 */
function isCronRequest(req: Request): boolean {
  const secret = req.headers.get("authorization")?.replace("Bearer ", "");
  return !!process.env.CRON_SECRET && secret === process.env.CRON_SECRET;
}

export async function GET(req: NextRequest) {
  if (!isCronRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Calcula período do mês anterior (em UTC pra consistência)
  const now = new Date();
  const firstOfThisMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const lastOfPrevMonth = new Date(firstOfThisMonth.getTime() - 86_400_000);
  const firstOfPrevMonth = new Date(Date.UTC(lastOfPrevMonth.getUTCFullYear(), lastOfPrevMonth.getUTCMonth(), 1));

  const periodStart = firstOfPrevMonth.toISOString().slice(0, 10);
  const periodEnd = lastOfPrevMonth.toISOString().slice(0, 10);

  const supabase = createAdminClient();
  const result = await generatePayoutsForPeriod(supabase, {
    periodStart,
    periodEnd,
  });

  // Audit + alerta admin sobre execução
  await supabase.from("admin_alerts").insert({
    kind: "monthly_payouts_generated",
    severity: result.skipped.length > 0 ? "warning" : "info",
    message: `Repasses mensais gerados pra ${periodStart} → ${periodEnd}: ${result.payoutsCreated} repasses criados (${result.doctorsProcessed} especialistas, R$ ${(result.totalCents / 100).toFixed(2)} total)${result.skipped.length > 0 ? `, ${result.skipped.length} skipped` : ""}.`,
    payload: {
      period_start: periodStart,
      period_end: periodEnd,
      ...result,
    } as never,
  });

  return NextResponse.json({
    ok: result.ok,
    period_start: periodStart,
    period_end: periodEnd,
    payouts_created: result.payoutsCreated,
    doctors_processed: result.doctorsProcessed,
    total_cents: result.totalCents,
    skipped: result.skipped,
  });
}
