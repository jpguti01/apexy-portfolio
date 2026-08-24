// src/app/api/cron/enrich-nutriments/route.ts
//
// Endpoint manual para enriquecer nutriments_extra dos itens de food_library
// que têm barcode mas não têm dados ricos ainda. Usa OFF API.
//
// Não está em vercel.json (Hobby plan limita a 2 crons; já estamos no max
// com apex-briefing + tokens-recalc-cap). Pra automação noturna, o
// tokens-recalc-cap já chama enrichNutrimentsBatch(50) consolidado.
//
// Pra rodar manualmente em batches maiores:
//   curl -H "Authorization: Bearer $CRON_SECRET" \
//     "https://apexy.app/api/cron/enrich-nutriments?max=200&delay=600"

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { enrichNutrimentsBatch } from "@/lib/food-library/enrich";
import { isAuthorizedCronRequest } from "@/lib/security/cron-auth";

// Vercel function timeout — enrich pode levar até 5min em batches grandes.
export const maxDuration = 300;

function isAuthorized(req: NextRequest): boolean {
  return isAuthorizedCronRequest(req);
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    return NextResponse.json({ error: "missing supabase env" }, { status: 500 });
  }

  // Service role pra updates owned by everyone (food_library is_public).
  const sb = createClient(url, key, { auth: { persistSession: false } });

  const { searchParams } = new URL(req.url);
  const maxItems = Math.min(Number(searchParams.get("max") ?? "100"), 500);
  const delayMs = Math.max(Number(searchParams.get("delay") ?? "600"), 200);

  const result = await enrichNutrimentsBatch(sb, { maxItems, delayMs });
  return NextResponse.json({ ok: true, ...result, params: { maxItems, delayMs } });
}
