// src/app/api/cron/food-audit-agent/route.ts
//
// Cron noturno do Food Auditor Agent.
// Schedule: 0 2 * * * UTC (02:00 — fora do horário dos outros crons).
// Auth: Authorization: Bearer $CRON_SECRET
//
// Processa N itens (default 50, hard cap 200).
//   - selectItemsToAudit: pega itens não auditados nos últimos 30 dias
//   - auditSingleFood: cross-ref TACO + OFF, chama Claude, persiste suggestion
//   - rate limit: delay 800ms entre items pra não pisar no OFF
//   - early exit no rate-limit 429 do OFF
//
// Spec: docs/superpowers/specs/2026-05-22-food-auditor-agent-design.md

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { auditSingleFood, selectItemsToAudit } from "@/lib/food-auditor/audit-item";
import { isAuthorizedCronRequest } from "@/lib/security/cron-auth";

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
  if (!process.env.ANTHROPIC_API_KEY && !process.env.AI_GATEWAY_API_KEY) {
    return NextResponse.json({ error: "missing anthropic credentials" }, { status: 500 });
  }

  const sb = createClient(url, key, { auth: { persistSession: false } });

  const { searchParams } = new URL(req.url);
  const maxItems = Math.min(Number(searchParams.get("max") ?? "50"), 200);
  const delayMs = Math.max(Number(searchParams.get("delay") ?? "800"), 300);

  const items = await selectItemsToAudit(sb, maxItems);
  if (items.length === 0) {
    return NextResponse.json({ ok: true, processed: 0, message: "no items to audit" });
  }

  const stats = {
    processed: 0,
    informational: 0,
    flag_name: 0,
    flag_macros: 0,
    low_confidence: 0,
    errored: 0,
  };

  for (const food of items) {
    const result = await auditSingleFood(sb, food);
    stats.processed++;
    if (result.ok) {
      if (result.action === "informational") stats.informational++;
      else if (result.action === "flag_name") stats.flag_name++;
      else if (result.action === "flag_macros") stats.flag_macros++;
      else if (result.action === "low_confidence") stats.low_confidence++;
    } else {
      stats.errored++;
    }

    // Throttle OFF + Anthropic
    if (stats.processed < items.length) {
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }

  return NextResponse.json({ ok: true, ...stats, params: { maxItems, delayMs } });
}
