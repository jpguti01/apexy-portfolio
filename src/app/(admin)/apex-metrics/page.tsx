// src/app/(admin)/apex-metrics/page.tsx
//
// Dashboard read-only com métricas de uso do Apex IA (todos os modos:
// Patient, CRM, Financial, Autofill, Admin).
//
// Lê apex_audit table (populada por todas as tool calls do agente) +
// faz agregações em memória pra evitar queries complexas.
//
// Sem custo: zero LLM calls, só query SQL.

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { MetricsHeader } from "./_components/metrics-header";
import { TopToolsCard } from "./_components/top-tools-card";
import { VolumeChartCard } from "./_components/volume-chart-card";
import { FailuresCard } from "./_components/failures-card";
import { ScopeBreakdownCard } from "./_components/scope-breakdown-card";
import { TopUsersCard } from "./_components/top-users-card";
import { ErrorsGroupedCard, type ErrorGroup } from "./_components/errors-grouped-card";
import { ModulesWhisperVisionCard, type ModulesData } from "./_components/modules-whisper-vision-card";

export const dynamic = "force-dynamic";

const WINDOW_DAYS = 30;

export interface ApexAuditRow {
  id: string;
  created_at: string;
  role: string | null;
  scope: string;
  tool_name: string;
  success: boolean;
  profile_id: string | null;
  doctor_id: string | null;
  patient_id: string | null;
  entity_type: string | null;
  entity_id: string | null;
  result_text: string | null;
}

export default async function ApexMetricsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles").select("role").eq("user_id", user.id).maybeSingle();
  if (!profile || profile.role !== "admin") redirect("/login");

  const cutoff = new Date(Date.now() - WINDOW_DAYS * 24 * 3600 * 1000).toISOString();

  const { data: audits } = await supabase
    .from("apex_audit")
    .select("id, created_at, role, scope, tool_name, success, profile_id, doctor_id, patient_id, entity_type, entity_id, result_text")
    .gte("created_at", cutoff)
    .order("created_at", { ascending: false })
    .limit(5000);

  const rows = (audits ?? []) as ApexAuditRow[];

  // KPIs
  const total = rows.length;
  const successCount = rows.filter((r) => r.success).length;
  const failureCount = total - successCount;
  const successRate = total > 0 ? (successCount / total) * 100 : 0;
  const uniqueUsers = new Set(rows.map((r) => r.profile_id).filter(Boolean)).size;
  const uniqueTools = new Set(rows.map((r) => r.tool_name)).size;

  // Top tools (por count)
  const toolCounts = new Map<string, { count: number; failures: number; lastUsed: string }>();
  for (const r of rows) {
    const existing = toolCounts.get(r.tool_name);
    if (existing) {
      existing.count += 1;
      if (!r.success) existing.failures += 1;
      if (r.created_at > existing.lastUsed) existing.lastUsed = r.created_at;
    } else {
      toolCounts.set(r.tool_name, { count: 1, failures: r.success ? 0 : 1, lastUsed: r.created_at });
    }
  }
  const topTools = Array.from(toolCounts.entries())
    .map(([name, stats]) => ({
      name,
      count: stats.count,
      failures: stats.failures,
      failureRate: stats.count > 0 ? (stats.failures / stats.count) * 100 : 0,
      lastUsed: stats.lastUsed,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 15);

  // Volume por dia (últimos 30 dias)
  const volumeByDay = new Map<string, { total: number; success: number; failure: number }>();
  for (let i = 0; i < WINDOW_DAYS; i++) {
    const d = new Date(Date.now() - i * 24 * 3600 * 1000);
    const key = d.toISOString().split("T")[0];
    volumeByDay.set(key, { total: 0, success: 0, failure: 0 });
  }
  for (const r of rows) {
    const day = r.created_at.split("T")[0];
    const stats = volumeByDay.get(day);
    if (stats) {
      stats.total += 1;
      if (r.success) stats.success += 1;
      else stats.failure += 1;
    }
  }
  const volumeSeries = Array.from(volumeByDay.entries())
    .map(([day, stats]) => ({ day, ...stats }))
    .sort((a, b) => a.day.localeCompare(b.day));

  // Scope breakdown (clinical/crm/financial/autofill/admin)
  const scopeCounts = new Map<string, number>();
  for (const r of rows) {
    scopeCounts.set(r.scope, (scopeCounts.get(r.scope) ?? 0) + 1);
  }
  const scopeBreakdown = Array.from(scopeCounts.entries())
    .map(([scope, count]) => ({ scope, count, pct: total > 0 ? (count / total) * 100 : 0 }))
    .sort((a, b) => b.count - a.count);

  // Top users (por count)
  const userCounts = new Map<string, { count: number; lastUsed: string; role: string | null }>();
  for (const r of rows) {
    if (!r.profile_id) continue;
    const existing = userCounts.get(r.profile_id);
    if (existing) {
      existing.count += 1;
      if (r.created_at > existing.lastUsed) existing.lastUsed = r.created_at;
      if (!existing.role && r.role) existing.role = r.role;
    } else {
      userCounts.set(r.profile_id, { count: 1, lastUsed: r.created_at, role: r.role });
    }
  }
  const topUserIds = Array.from(userCounts.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 10);

  // Fetch nomes pros top user ids
  const topUserProfileIds = topUserIds.map(([id]) => id);
  const { data: profileNames } = topUserProfileIds.length > 0
    ? await supabase
        .from("profiles")
        .select("id, name")
        .in("id", topUserProfileIds)
    : { data: [] };
  const nameMap = new Map<string, string>();
  for (const p of profileNames ?? []) {
    if (p.name) nameMap.set(p.id, p.name);
  }

  const topUsers = topUserIds.map(([profileId, stats]) => ({
    profileId,
    name: nameMap.get(profileId) ?? null,
    role: stats.role,
    count: stats.count,
    lastUsed: stats.lastUsed,
  }));

  // Últimas falhas (pra investigar)
  const recentFailures = rows
    .filter((r) => !r.success)
    .slice(0, 20);

  // Errors agrupados por signature (primeiras 80 chars do result_text normalizado)
  function errorSignature(text: string | null): string {
    if (!text) return "[sem mensagem]";
    return text
      .toLowerCase()
      .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, "<uuid>")
      .replace(/\d+/g, "<n>")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 80);
  }

  const errorGroupsMap = new Map<string, { count: number; lastSeen: string; tools: Set<string>; sample: string }>();
  for (const r of rows) {
    if (r.success) continue;
    const sig = errorSignature(r.result_text);
    const existing = errorGroupsMap.get(sig);
    if (existing) {
      existing.count += 1;
      if (r.created_at > existing.lastSeen) existing.lastSeen = r.created_at;
      existing.tools.add(r.tool_name);
    } else {
      errorGroupsMap.set(sig, {
        count: 1,
        lastSeen: r.created_at,
        tools: new Set([r.tool_name]),
        sample: r.result_text?.slice(0, 200) ?? "[sem mensagem]",
      });
    }
  }
  const errorGroups: ErrorGroup[] = Array.from(errorGroupsMap.entries())
    .filter(([, stats]) => stats.count >= 2) // Só padrões recorrentes
    .map(([signature, stats]) => ({
      signature,
      count: stats.count,
      lastSeen: stats.lastSeen,
      tools: Array.from(stats.tools),
      sample: stats.sample,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // ─── Modules data (Whisper + Vision) — janela 7d, tabelas dedicadas ───
  const cutoff7d = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();

  const [whisperLogs, visionLogs, visionItems] = await Promise.all([
    supabase
      .from("whisper_utterances_log" as never)
      .select("generated_ms, skipped, persona_slug")
      .gte("created_at", cutoff7d)
      .limit(5000),
    supabase
      .from("food_logs")
      .select("id, vision_inference_ms, vision_confidence_avg")
      .eq("source", "vision")
      .gte("created_at", cutoff7d)
      .limit(2000),
    supabase
      .from("food_log_items")
      .select("food_log_id, content_item_id")
      .gte("created_at", cutoff7d)
      .limit(10000),
  ]);

  type WhisperLogLite = { generated_ms: number | null; skipped: boolean | null; persona_slug: string | null };
  type VisionLogLite = { id: string; vision_inference_ms: number | null; vision_confidence_avg: number | null };

  const whisperRows = (whisperLogs.data as unknown as WhisperLogLite[] | null) ?? [];
  const visionRows = (visionLogs.data as VisionLogLite[] | null) ?? [];
  const visionItemRows = (visionItems.data as Array<{ food_log_id: string; content_item_id: string | null }> | null) ?? [];

  // Whisper KPIs
  const whisperLat = whisperRows
    .map((r) => r.generated_ms)
    .filter((n): n is number => typeof n === "number" && n > 0)
    .sort((a, b) => a - b);
  const whisperSkipped = whisperRows.filter((r) => r.skipped === true).length;
  const whisperPersonaCount = new Map<string, number>();
  for (const r of whisperRows) {
    if (!r.persona_slug) continue;
    whisperPersonaCount.set(r.persona_slug, (whisperPersonaCount.get(r.persona_slug) ?? 0) + 1);
  }
  const topPersona = Array.from(whisperPersonaCount.entries()).sort((a, b) => b[1] - a[1])[0] ?? null;

  // Vision KPIs
  const visionLat = visionRows
    .map((r) => r.vision_inference_ms)
    .filter((n): n is number => typeof n === "number" && n > 0)
    .sort((a, b) => a - b);
  const visionConfidences = visionRows
    .map((r) => r.vision_confidence_avg)
    .filter((n): n is number => typeof n === "number" && n >= 0);
  const visionLogIds = new Set(visionRows.map((r) => r.id));
  const itemsOfVisionLogs = visionItemRows.filter((it) => visionLogIds.has(it.food_log_id));
  const matchedItems = itemsOfVisionLogs.filter((it) => it.content_item_id !== null).length;

  function percentile(sorted: number[], p: number): number {
    if (sorted.length === 0) return 0;
    const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
    return Math.round(sorted[idx]);
  }
  function avg(nums: number[]): number {
    if (nums.length === 0) return 0;
    return Math.round(nums.reduce((s, n) => s + n, 0) / nums.length);
  }
  function avgFloat(nums: number[]): number {
    if (nums.length === 0) return 0;
    return nums.reduce((s, n) => s + n, 0) / nums.length;
  }

  const modulesData: ModulesData = {
    whisper: {
      count_7d: whisperRows.length,
      p95_latency_ms: percentile(whisperLat, 95),
      avg_latency_ms: avg(whisperLat),
      skipped_pct: whisperRows.length > 0 ? (whisperSkipped / whisperRows.length) * 100 : 0,
      top_persona: topPersona ? { slug: topPersona[0], count: topPersona[1] } : null,
    },
    vision: {
      count_7d: visionRows.length,
      p95_latency_ms: percentile(visionLat, 95),
      avg_latency_ms: avg(visionLat),
      match_rate_pct:
        itemsOfVisionLogs.length > 0 ? (matchedItems / itemsOfVisionLogs.length) * 100 : 0,
      avg_confidence: avgFloat(visionConfidences),
    },
  };

  return (
    <div className="min-h-screen p-6 md:p-10 max-w-7xl mx-auto space-y-6">
      <MetricsHeader
        windowDays={WINDOW_DAYS}
        totalCalls={total}
        successRate={successRate}
        failureCount={failureCount}
        uniqueUsers={uniqueUsers}
        uniqueTools={uniqueTools}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <VolumeChartCard series={volumeSeries} windowDays={WINDOW_DAYS} />
        </div>
        <ScopeBreakdownCard breakdown={scopeBreakdown} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <TopToolsCard tools={topTools} />
        <TopUsersCard users={topUsers} />
      </div>

      <ModulesWhisperVisionCard data={modulesData} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ErrorsGroupedCard groups={errorGroups} />
        <FailuresCard failures={recentFailures} />
      </div>
    </div>
  );
}
