import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { ingestAnalyticsEvent } from "@/lib/intelligence/analytics-ingest";

export const dynamic = "force-dynamic";

const payloadSchema = z
  .object({
    name: z.string().min(2).max(80).optional(),
    type: z.string().min(2).max(80).optional(),
    props: z.record(z.string(), z.unknown()).optional(),
    context: z.record(z.string(), z.unknown()).optional(),
    source: z
      .enum(["server", "client", "cron", "api", "webhook", "mobile", "connect"])
      .optional(),
    session_id: z.string().max(120).nullable().optional(),
    sessionId: z.string().max(120).nullable().optional(),
    event_version: z.number().int().min(1).max(20).optional(),
    eventVersion: z.number().int().min(1).max(20).optional(),
  })
  .passthrough();

export async function POST(request: NextRequest) {
  let payload: z.infer<typeof payloadSchema>;
  try {
    payload = payloadSchema.parse(await request.json());
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_payload" }, { status: 400 });
  }

  const eventName = payload.name ?? payload.type;
  if (!eventName) {
    return NextResponse.json({ ok: false, error: "missing_event_name" }, { status: 400 });
  }

  const auth = await resolveAuthContext();
  const admin = createAdminClient();
  const result = await ingestAnalyticsEvent(
    admin,
    {
      name: eventName,
      props: payload.props ?? extractLegacyProps(payload),
      context: {
        ...(payload.context ?? {}),
        path: request.nextUrl.pathname,
        referrer: request.headers.get("referer") ?? null,
        user_agent_family: classifyUserAgent(request.headers.get("user-agent")),
      },
      source: payload.source ?? "client",
      sessionId: payload.sessionId ?? payload.session_id ?? null,
      eventVersion: payload.eventVersion ?? payload.event_version ?? 1,
    },
    auth,
  );

  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true, id: result.eventId });
}

async function resolveAuthContext(): Promise<{
  profileId: string | null;
  patientId: string | null;
  role: string | null;
}> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { profileId: null, patientId: null, role: null };

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, role")
      .eq("user_id", user.id)
      .maybeSingle();
    if (!profile) return { profileId: null, patientId: null, role: null };

    let patientId: string | null = null;
    if (profile.role === "patient") {
      const { data: patient } = await supabase
        .from("patients")
        .select("id")
        .eq("profile_id", profile.id)
        .maybeSingle();
      patientId = patient?.id ?? null;
    }

    return { profileId: profile.id, patientId, role: profile.role };
  } catch {
    return { profileId: null, patientId: null, role: null };
  }
}

function extractLegacyProps(payload: Record<string, unknown>): Record<string, unknown> {
  const props: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (
      key === "name" ||
      key === "type" ||
      key === "source" ||
      key === "context" ||
      key === "session_id" ||
      key === "sessionId" ||
      key === "event_version" ||
      key === "eventVersion"
    ) {
      continue;
    }
    props[key] = value;
  }
  return props;
}

function classifyUserAgent(userAgent: string | null): string | null {
  if (!userAgent) return null;
  const ua = userAgent.toLowerCase();
  if (ua.includes("iphone") || ua.includes("ipad") || ua.includes("ios")) return "ios";
  if (ua.includes("android")) return "android";
  if (ua.includes("chrome")) return "chrome";
  if (ua.includes("safari")) return "safari";
  if (ua.includes("firefox")) return "firefox";
  return "other";
}
