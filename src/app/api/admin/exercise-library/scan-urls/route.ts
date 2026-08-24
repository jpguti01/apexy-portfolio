import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { extractExerciseCandidate, assertSupportedExerciseUrl } from '@/lib/exercise-library/url-scanner';

export const dynamic = 'force-dynamic';

const MAX_URLS = 20;
const FETCH_TIMEOUT_MS = 12000;

export async function POST(req: Request): Promise<NextResponse> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { data: profile } = await sb.from('profiles').select('role').eq('user_id', user.id).single();
  const role = (profile as { role?: string } | null)?.role;
  if (role !== 'admin') return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  let body: { urls?: string[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 });
  }

  const urls = Array.from(new Set((body.urls ?? []).map((url) => url.trim()).filter(Boolean)));
  if (urls.length === 0) return NextResponse.json({ error: 'urls_required' }, { status: 400 });
  if (urls.length > MAX_URLS) {
    return NextResponse.json({ error: `too_many_urls_max_${MAX_URLS}` }, { status: 413 });
  }

  const candidates = [];
  const failed = [];

  for (const rawUrl of urls) {
    try {
      const url = assertSupportedExerciseUrl(rawUrl);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
      let res: Response;
      try {
        res = await fetch(url, {
          signal: controller.signal,
          headers: {
            'User-Agent': 'Apexy-ExerciseScanner/1.0 (+https://apexy.app)',
            Accept: 'text/html,application/xhtml+xml',
          },
        });
      } finally {
        clearTimeout(timeout);
      }
      if (!res.ok) throw new Error(`fetch_failed_${res.status}`);
      const contentType = res.headers.get('content-type') ?? '';
      if (!contentType.includes('text/html')) throw new Error('not_html');
      const html = await res.text();
      candidates.push(extractExerciseCandidate(url.toString(), html));
    } catch (err) {
      failed.push({
        url: rawUrl,
        error: err instanceof Error ? err.message : 'scan_failed',
      });
    }
  }

  return NextResponse.json({
    ok: true,
    candidates,
    failed,
    supported_hosts: ['appbefit.com', 'smartworkout.app'],
  });
}
