import { type NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { deleteSoftDeletedAccounts } from "@/lib/lgpd/delete-accounts";
import { isAuthorizedCronRequest } from "@/lib/security/cron-auth";

/**
 * LGPD art. 18, VI — hard delete de contas em soft delete há mais de 30 dias.
 *
 * Lógica em `src/lib/lgpd/delete-accounts.ts` para permitir consolidação com
 * `apex-briefing` cron (Hobby plan tem limite 2 crons no vercel.json).
 *
 * Auth: Authorization: Bearer CRON_SECRET (Vercel Cron envia automaticamente).
 */
export async function GET(request: NextRequest) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const result = await deleteSoftDeletedAccounts(supabase, 30);
  return NextResponse.json({ ok: true, ...result });
}
