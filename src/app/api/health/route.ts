import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const startedAt = performance.now();
  const checks = {
    configuration: Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY,
    ),
    database: false,
  };

  if (checks.configuration) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4_000);
    try {
      const { error } = await createAdminClient()
        .from('profiles')
        .select('id', { head: true })
        .limit(1)
        .abortSignal(controller.signal);
      checks.database = !error;
    } catch {
      checks.database = false;
    } finally {
      clearTimeout(timeout);
    }
  }

  const healthy = Object.values(checks).every(Boolean);
  const latencyMs = Math.round(performance.now() - startedAt);
  return NextResponse.json(
    {
      status: healthy ? 'healthy' : 'degraded',
      checks,
      latency_ms: latencyMs,
      release: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ?? 'local',
      timestamp: new Date().toISOString(),
    },
    {
      status: healthy ? 200 : 503,
      headers: {
        'Cache-Control': 'no-store',
        'X-Health-Latency-Ms': String(latencyMs),
      },
    },
  );
}
