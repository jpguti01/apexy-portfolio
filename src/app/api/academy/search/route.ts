import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { searchTutorials } from '@/lib/academy/search';

export const dynamic = 'force-dynamic';

export async function GET(req: Request): Promise<NextResponse> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { data: profile } = await sb.from('profiles').select('role').eq('user_id', user.id).single();
  const role = (profile as { role: string } | null)?.role;
  if (role !== 'patient' && role !== 'doctor' && role !== 'admin') {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q')?.trim();
  const route = searchParams.get('route');

  // admin sees both audiences; patient → patient, doctor → doctor
  const audience: 'patient' | 'doctor' = role === 'admin' ? 'doctor' : (role as 'patient' | 'doctor');

  // Route-only mode: HelpContextButton on a doctor page calls with route=/agenda etc.
  // Returns up to 5 tutorials whose route_match overlaps with the requested route.
  if (!q) {
    if (!route) return NextResponse.json({ results: [] });
    const audienceFilter: ('patient' | 'doctor' | 'both')[] = [audience, 'both'];
    const sbAny = sb as unknown as {
      from: (t: string) => {
        select: (cols: string) => {
          not: (col: string, op: string, val: unknown) => {
            is: (col: string, val: unknown) => {
              in: (col: string, vals: unknown[]) => {
                overlaps: (col: string, vals: unknown[]) => {
                  order: (col: string, opts: { ascending: boolean }) => {
                    order: (col: string, opts: { ascending: boolean }) => {
                      limit: (n: number) => Promise<{ data: Array<{
                        slug: string;
                        title: string;
                        duration_sec: number;
                        bunny_thumbnail_url: string | null;
                      }> | null; error: unknown }>;
                    };
                  };
                };
              };
            };
          };
        };
      };
    };
    const result = await sbAny
      .from('tutorials')
      .select('slug, title, duration_sec, bunny_thumbnail_url')
      .not('published_at', 'is', null)
      .is('archived_at', null)
      .in('audience', audienceFilter)
      .overlaps('route_match', [route])
      .order('is_essential', { ascending: false })
      .order('published_at', { ascending: false })
      .limit(5);
    const rows = result.data ?? [];
    return NextResponse.json({
      results: rows.map((r) => ({
        kind: 'tutorial' as const,
        tutorial_slug: r.slug,
        deep_link: `/ajuda/v/${r.slug}`,
        title: r.title,
        duration_sec: r.duration_sec,
        preview_thumbnail: r.bunny_thumbnail_url,
      })),
    });
  }

  const result = await searchTutorials({
    supabase: sb,
    query: q,
    currentRoute: route,
    audience,
  });

  return NextResponse.json({
    results: result && result.found ? [result] : [],
  });
}
