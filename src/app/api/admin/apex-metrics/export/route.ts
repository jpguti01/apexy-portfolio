// src/app/api/admin/apex-metrics/export/route.ts
//
// Exporta CSV dos audits do Apex IA dos últimos N dias (default 30).
// Auth: profile.role === 'admin'. Download direto com Content-Disposition.

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

function csvEscape(v: unknown): string {
  if (v === null || v === undefined) return "";
  let s = String(v);
  // Mitigação CSV Formula Injection (CWE-1236): se a célula começar com
  // =, +, -, @, \t ou \r, Excel/Sheets interpreta como fórmula. Prefixa
  // com aspa simples pra forçar string. Apex_audit.result_text pode
  // conter LLM-gen text que comece com - ou =.
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  // Se contém vírgula, aspas ou newline, envelopa em aspas e duplica aspas internas
  if (/[,"\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function GET(req: NextRequest): Promise<Response> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data: profile } = await sb
    .from("profiles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile || profile.role !== "admin") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const days = Math.min(Math.max(Number(searchParams.get("days") ?? "30"), 1), 365);
  const limit = Math.min(Math.max(Number(searchParams.get("limit") ?? "10000"), 1), 50000);
  const cutoff = new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();

  const { data: rows, error } = await sb
    .from("apex_audit")
    .select("id, created_at, role, scope, tool_name, success, profile_id, doctor_id, patient_id, entity_type, entity_id, result_text")
    .gte("created_at", cutoff)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    return NextResponse.json({ error: "query_failed", detail: error.message }, { status: 500 });
  }

  const headers = [
    "id", "created_at", "role", "scope", "tool_name", "success",
    "profile_id", "doctor_id", "patient_id", "entity_type", "entity_id", "result_text",
  ];

  const lines: string[] = [headers.join(",")];
  for (const r of rows ?? []) {
    lines.push([
      csvEscape(r.id),
      csvEscape(r.created_at),
      csvEscape(r.role),
      csvEscape(r.scope),
      csvEscape(r.tool_name),
      csvEscape(r.success),
      csvEscape(r.profile_id),
      csvEscape(r.doctor_id),
      csvEscape(r.patient_id),
      csvEscape(r.entity_type),
      csvEscape(r.entity_id),
      csvEscape(r.result_text),
    ].join(","));
  }

  const csv = lines.join("\n");
  const filename = `apex-audit-${new Date().toISOString().split("T")[0]}-${days}d.csv`;

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
