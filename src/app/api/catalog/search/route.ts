import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { SearchParamsSchema } from '@/lib/catalog/schema';
import { searchContent } from '@/lib/catalog/queries';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const raw: Record<string, unknown> = {
    q: url.searchParams.get('q') ?? undefined,
    kind: url.searchParams.get('kind') ?? undefined,
    meal_type: url.searchParams.get('meal_type') ?? undefined,
    muscle_group: url.searchParams.get('muscle_group') ?? undefined,
    difficulty: url.searchParams.get('difficulty') ?? undefined,
    equipment: url.searchParams.get('equipment') ?? undefined,
    limit: url.searchParams.get('limit') ? Number(url.searchParams.get('limit')) : undefined,
  };
  const df = url.searchParams.getAll('diet_flag');
  if (df.length) raw.diet_flags = df;

  let params;
  try {
    params = SearchParamsSchema.parse(raw);
  } catch (e) {
    return NextResponse.json(
      { error: 'invalid_query', details: String(e) },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { items } = await searchContent(supabase, params);
  return NextResponse.json({ items, query: params });
}
