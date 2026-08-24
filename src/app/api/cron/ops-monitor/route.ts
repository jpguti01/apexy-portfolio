import * as Sentry from '@sentry/nextjs';
import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import type { Json } from '@/types/database';

export const dynamic = 'force-dynamic';

type HealthPayload = {
  status?: string;
  checks?: Record<string, boolean>;
  latency_ms?: number;
  release?: string;
  timestamp?: string;
};

function isCronRequest(req: Request): boolean {
  const secret = req.headers.get('authorization')?.replace('Bearer ', '');
  return Boolean(process.env.CRON_SECRET && secret === process.env.CRON_SECRET);
}

function healthUrl(): string {
  const explicit = process.env.UPTIME_CHECK_URL?.trim();
  if (explicit) return explicit;

  const site = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
  return `${site || 'https://apexy.app'}/api/health`;
}

async function notifyOps(event: Record<string, unknown>) {
  const webhook = process.env.OBSERVABILITY_WEBHOOK_URL;
  if (!webhook) return false;

  const res = await fetch(webhook, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(process.env.OBSERVABILITY_WEBHOOK_TOKEN
        ? { Authorization: `Bearer ${process.env.OBSERVABILITY_WEBHOOK_TOKEN}` }
        : {}),
    },
    body: JSON.stringify(event),
    signal: AbortSignal.timeout(5000),
  });

  return res.ok;
}

async function notifySentry(event: Record<string, unknown>) {
  if (!process.env.SENTRY_DSN && !process.env.NEXT_PUBLIC_SENTRY_DSN) return false;

  const payload = event.payload && typeof event.payload === 'object'
    ? event.payload as Record<string, unknown>
    : {};
  const eventId = Sentry.captureMessage(String(event.message ?? 'Apexy healthcheck degraded'), {
    level: 'error',
    tags: {
      scope: 'ops_monitor',
      kind: String(event.kind ?? 'ops_monitor_degraded'),
      severity: String(event.severity ?? 'critical'),
      http_status: String(payload.http_status ?? 'unknown'),
    },
    extra: {
      event,
    },
  });

  await Sentry.flush(2000);
  return Boolean(eventId);
}

async function fetchHealth(): Promise<{
  ok: boolean;
  status: number;
  latencyMs: number;
  body: HealthPayload | null;
  error?: string;
}> {
  const startedAt = performance.now();
  try {
    const res = await fetch(healthUrl(), {
      cache: 'no-store',
      headers: { 'User-Agent': 'Apexy-Ops-Monitor/1.0' },
      signal: AbortSignal.timeout(8000),
    });
    const latencyMs = Math.round(performance.now() - startedAt);
    const text = await res.text();
    let body: HealthPayload | null = null;
    try {
      body = JSON.parse(text) as HealthPayload;
    } catch {
      body = { status: 'invalid_json' };
    }

    return {
      ok: res.ok && body.status === 'healthy',
      status: res.status,
      latencyMs,
      body,
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      latencyMs: Math.round(performance.now() - startedAt),
      body: null,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

export async function GET(req: Request) {
  if (!isCronRequest(req)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const checkedAt = new Date().toISOString();
  const result = await fetchHealth();
  const db = createAdminClient();

  if (result.ok) {
    await db
      .from('admin_alerts')
      .update({
        dismissed_at: checkedAt,
        payload: {
          scope: 'ops_monitor',
          auto_resolved_at: checkedAt,
          last_healthy_release: result.body?.release ?? null,
        } satisfies Json,
      })
      .eq('kind', 'other')
      .is('dismissed_at', null)
      .contains('payload', { scope: 'ops_monitor' });

    return NextResponse.json({
      ok: true,
      status: 'healthy',
      latency_ms: result.latencyMs,
      checked_at: checkedAt,
    });
  }

  const payload = {
    scope: 'ops_monitor',
    checked_at: checkedAt,
    url: healthUrl(),
    http_status: result.status,
    latency_ms: result.latencyMs,
    health: result.body,
    error: result.error ?? null,
  } satisfies Json;

  const since = new Date(Date.now() - 2 * 60 * 60_000).toISOString();
  const { data: recent } = await db
    .from('admin_alerts')
    .select('id')
    .eq('kind', 'other')
    .eq('severity', 'critical')
    .is('dismissed_at', null)
    .gte('created_at', since)
    .contains('payload', { scope: 'ops_monitor' })
    .limit(1);

  const event = {
    kind: 'ops_monitor_degraded',
    severity: 'critical',
    message: `Apexy healthcheck degraded (${result.status || 'network'}).`,
    payload,
  };

  if (!recent?.length) {
    await db.from('admin_alerts').insert({
      kind: 'other',
      severity: 'critical',
      message: event.message,
      payload,
    });
    await Promise.allSettled([
      notifyOps(event),
      notifySentry(event),
    ]);
  }

  return NextResponse.json(
    {
      ok: false,
      status: 'degraded',
      notified: !recent?.length,
      latency_ms: result.latencyMs,
      checked_at: checkedAt,
    },
    { status: 503 },
  );
}
