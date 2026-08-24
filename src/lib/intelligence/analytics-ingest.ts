import type { SupabaseClient } from "@supabase/supabase-js";
import type { Json } from "@/types/database";
import { untyped } from "@/lib/supabase/untyped";
import type { AnalyticsEventIngestInput } from "./types";

type AuthProfile = {
  profileId: string | null;
  patientId: string | null;
  role: string | null;
};

const EVENT_NAME_RE = /^[a-z][a-z0-9_:.:-]{1,79}$/;

export function normalizeAnalyticsEventName(input: string): string | null {
  const normalized = input.trim().toLowerCase().replace(/[^a-z0-9_:.:-]+/g, "_");
  if (!EVENT_NAME_RE.test(normalized)) return null;
  return normalized;
}

export async function ingestAnalyticsEvent(
  supabase: SupabaseClient,
  input: AnalyticsEventIngestInput,
  auth: AuthProfile = { profileId: null, patientId: null, role: null },
): Promise<{ ok: true; eventId: string | null } | { ok: false; error: string }> {
  const eventName = normalizeAnalyticsEventName(input.name);
  if (!eventName) return { ok: false, error: "invalid_event_name" };

  const props = sanitizeJsonObject(input.props ?? {});
  const context = sanitizeJsonObject({
    ...(input.context ?? {}),
    role: auth.role,
  });

  const { data, error } = await untyped(supabase)
    .from("analytics_events")
    .insert({
      event_name: eventName,
      props_json: props as Json,
      context_json: context as Json,
      source: input.source ?? "server",
      session_id: input.sessionId ?? null,
      event_version: input.eventVersion ?? 1,
      profile_id: auth.profileId,
      patient_id: auth.patientId,
    })
    .select("id")
    .maybeSingle();

  if (error) return { ok: false, error: error.message };
  return { ok: true, eventId: data?.id ?? null };
}

export function sanitizeJsonObject(value: Record<string, unknown>): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};

  for (const [key, raw] of Object.entries(value)) {
    if (raw === undefined || typeof raw === "function" || typeof raw === "symbol") continue;
    cleaned[key.slice(0, 80)] = sanitizeJsonValue(raw, 0);
  }

  return cleaned;
}

function sanitizeJsonValue(value: unknown, depth: number): unknown {
  if (depth > 4) return "[depth_limit]";
  if (value === null) return null;
  if (typeof value === "string") return value.length > 500 ? `${value.slice(0, 500)}...` : value;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "boolean") return value;
  if (Array.isArray(value)) return value.slice(0, 40).map((item) => sanitizeJsonValue(item, depth + 1));
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const cleaned: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(obj).slice(0, 80)) {
      if (child === undefined || typeof child === "function" || typeof child === "symbol") continue;
      cleaned[key.slice(0, 80)] = sanitizeJsonValue(child, depth + 1);
    }
    return cleaned;
  }
  return String(value);
}
