import type { Instrumentation } from 'next';
import * as Sentry from '@sentry/nextjs';

function sanitizedMessage(error: Error): string {
  return error.message
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]')
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/gi, '[uuid]')
    .slice(0, 500);
}

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('../sentry.server.config');
  }

  if (process.env.NEXT_RUNTIME === 'edge') {
    await import('../sentry.edge.config');
  }
}

async function persistOperationalError(event: Record<string, unknown>) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) return false;

  const response = await fetch(`${supabaseUrl}/rest/v1/admin_alerts`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({
      kind: 'other',
      severity: 'critical',
      message: `Unhandled request error: ${String(event.message ?? 'unknown').slice(0, 300)}`,
      payload: event,
    }),
    signal: AbortSignal.timeout(5000),
  });
  return response.ok;
}

export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  Sentry.captureRequestError(error, request, context);

  const normalizedError = error instanceof Error ? error : new Error(String(error));
  const digest = typeof error === 'object' && error && 'digest' in error
    ? String(error.digest)
    : undefined;
  const event = {
    kind: 'next_request_error',
    name: normalizedError.name,
    message: sanitizedMessage(normalizedError),
    digest,
    path: request.path.split('?')[0],
    method: request.method,
    route_path: context.routePath,
    route_type: context.routeType,
    router_kind: context.routerKind,
    occurred_at: new Date().toISOString(),
  };

  const webhook = process.env.OBSERVABILITY_WEBHOOK_URL;
  if (!webhook) {
    try {
      if (await persistOperationalError(event)) return;
    } catch (reportingError) {
      console.error('[observability] database delivery failed', reportingError);
    }
    console.error('[observability]', event);
    return;
  }

  try {
    await fetch(webhook, {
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
  } catch (reportingError) {
    console.error('[observability] webhook delivery failed', reportingError);
    try {
      if (await persistOperationalError(event)) return;
    } catch (fallbackError) {
      console.error('[observability] database fallback failed', fallbackError);
    }
    console.error('[observability]', event);
  }
};
