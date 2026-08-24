// src/app/api/admin/food-audit/run-batch/route.ts
//
// Processa N itens (default 50, max 100) com paralelismo controlado (3 LLM calls em paralelo).
// Designed pra ser chamado em loop pelo client — cada chamada cabe em ~250s, retorna stats.
//
// POST /api/admin/food-audit/run-batch { limit?: number }
// Auth: profile.role === 'admin'

import { NextRequest, NextResponse } from "next/server";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { auditSingleFood, selectItemsToAudit } from "@/lib/food-auditor/audit-item";

export const maxDuration = 300;

const PARALLELISM = 3;

// KILL SWITCH — full audit batch desabilitado em 2026-05-23 a pedido do owner
// pra preservar créditos Anthropic. Pra reabilitar: setar FOOD_AUDIT_BATCH_ENABLED=true
// no .env.local OU deletar este bloco. Batch manual de 10 itens (/api/admin/food-audit/run)
// e cron noturno (/api/cron/food-audit-agent) continuam funcionando normalmente.
const KILL_SWITCH_ACTIVE = process.env.FOOD_AUDIT_BATCH_ENABLED !== "true";

export async function POST(req: NextRequest): Promise<NextResponse> {
  if (KILL_SWITCH_ACTIVE) {
    return NextResponse.json(
      {
        ok: false,
        error: "Full audit batch desabilitado — setar FOOD_AUDIT_BATCH_ENABLED=true no .env.local pra reativar. Use /api/admin/food-audit/run pra 1 item ou o cron noturno automático.",
        done: true,
      },
      { status: 503 },
    );
  }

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

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ error: "missing supabase env" }, { status: 500 });
  if (!process.env.ANTHROPIC_API_KEY && !process.env.AI_GATEWAY_API_KEY) {
    return NextResponse.json({ error: "missing anthropic credentials" }, { status: 500 });
  }

  const sb = createAdminClient(url, key, { auth: { persistSession: false } });

  const body = (await req.json().catch(() => ({}))) as { limit?: number };
  const limit = Math.min(Math.max(body.limit ?? 50, 1), 100);

  const items = await selectItemsToAudit(sb, limit);

  if (items.length === 0) {
    // Quantos restam no total pra UI saber que pode parar
    const { count: remaining } = await sb
      .from("food_library")
      .select("*", { count: "exact", head: true })
      .eq("is_public", true);
    return NextResponse.json({
      ok: true,
      processed: 0,
      remaining: 0,
      done: true,
      total_public: remaining ?? 0,
    });
  }

  const stats = { processed: 0, informational: 0, flag_name: 0, flag_macros: 0, low_confidence: 0, errored: 0 };

  // Processa em chunks de PARALLELISM
  for (let i = 0; i < items.length; i += PARALLELISM) {
    const chunk = items.slice(i, i + PARALLELISM);
    const results = await Promise.allSettled(chunk.map((food) => auditSingleFood(sb, food)));
    for (const r of results) {
      stats.processed++;
      if (r.status === "fulfilled" && r.value.ok) {
        const action = r.value.action;
        if (action === "informational") stats.informational++;
        else if (action === "flag_name") stats.flag_name++;
        else if (action === "flag_macros") stats.flag_macros++;
        else if (action === "low_confidence") stats.low_confidence++;
      } else {
        stats.errored++;
      }
    }
    // breve respiro entre chunks pra não estressar OFF/Anthropic
    if (i + PARALLELISM < items.length) {
      await new Promise((res) => setTimeout(res, 400));
    }
  }

  // Stats pra UI de progresso
  const { count: totalPublic } = await sb
    .from("food_library")
    .select("*", { count: "exact", head: true })
    .eq("is_public", true);

  const { count: auditedAlready } = await sb
    .from("food_audit_suggestions")
    .select("food_id", { count: "exact", head: true });

  return NextResponse.json({
    ok: true,
    ...stats,
    done: false,
    total_public: totalPublic ?? 0,
    audited_so_far: auditedAlready ?? 0,
  });
}
