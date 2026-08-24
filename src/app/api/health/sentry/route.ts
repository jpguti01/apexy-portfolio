import * as Sentry from '@sentry/nextjs';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isAuthorized(req: Request): boolean {
  const secret = req.headers.get('authorization')?.replace('Bearer ', '');
  return Boolean(process.env.CRON_SECRET && secret === process.env.CRON_SECRET);
}

function sentryConfigured(): boolean {
  return Boolean(process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN);
}

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  return NextResponse.json({
    ok: true,
    configured: sentryConfigured(),
    release: process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA ?? null,
  });
}

export async function POST(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  if (!sentryConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Sentry is not configured. Set SENTRY_DSN and NEXT_PUBLIC_SENTRY_DSN first.',
      },
      { status: 503 },
    );
  }

  const eventId = Sentry.captureMessage('Apexy Sentry smoke test', {
    level: 'info',
    tags: {
      scope: 'ops_monitoring',
      test: 'sentry_smoke_test',
    },
    extra: {
      route: '/api/health/sentry',
      release: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
      environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? null,
      checked_at: new Date().toISOString(),
    },
  });

  const flushed = await Sentry.flush(2000);

  return NextResponse.json({
    ok: true,
    event_id: eventId,
    flushed,
  });
}
